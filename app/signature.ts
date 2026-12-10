import {
  type JsonWebKeyInput,
  type KeyObject,
  createPublicKey,
} from 'node:crypto';
import jwt, { type JwtPayload } from 'jsonwebtoken';

// Claims of a Poool release signature (format version 1)
export interface ReleaseClaims extends JwtPayload {
  ver: number;
  iss: string;
  aud: string;
  sub?: string;
  iid: string;
  hit: string;
  action: string;
  jti: string;
  iat: number;
  exp: number;
}

export type ReleaseRefusal =
  | 'missing_signature'
  | 'malformed_signature'
  | 'unknown_key'
  | 'invalid_signature'
  | 'expired_signature'
  | 'unsupported_version'
  | 'wrong_article'
  | 'already_used';

export class ReleaseError extends Error {
  constructor (public reason: ReleaseRefusal) {
    super(reason);
  }
}

type Jwk = JsonWebKeyInput['key'] & { kid?: string };

let jwksCache: Jwk[] | null = null;
let jwksFetchedAt = 0;

// Minimum delay between two JWKS fetches: a forged JWT with a random kid
// must not trigger one Poool API call per request
const JWKS_REFRESH_INTERVAL = 60 * 1000;

const fetchJwks = async (): Promise<Jwk[]> => {
  const res = await fetch(
    `${process.env.POOOL_API_URL}/api/v4/rest/access/signature/jwks` +
    `?bundleId=${process.env.NEXT_PUBLIC_POOOL_ID}`,
    { headers: { Authorization: `Bearer ${process.env.POOOL_PAT}` } },
  );

  if (!res.ok) {
    throw new Error(`Unable to fetch Poool JWKS (${res.status})`);
  }

  return (await res.json()).keys;
};

// Picks the public key matching the JWT `kid` header. The JWKS is cached
// and fetched again when the kid is unknown (key rotation), at most once
// per JWKS_REFRESH_INTERVAL.
const getPublicKey = async (kid?: string): Promise<KeyObject> => {
  if (process.env.POOOL_PUBLIC_KEY) {
    return createPublicKey({
      key: Buffer.from(process.env.POOOL_PUBLIC_KEY, 'base64'),
      format: 'der',
      type: 'spki',
    });
  }

  // Poool always signs with a kid: a token without one is not worth a fetch
  if (!kid) {
    throw new ReleaseError('unknown_key');
  }

  const find = (keys: Jwk[]) => keys.find(key => key.kid === kid);
  let jwk = jwksCache && find(jwksCache);

  if (!jwk && Date.now() - jwksFetchedAt >= JWKS_REFRESH_INTERVAL) {
    jwksFetchedAt = Date.now();
    jwksCache = await fetchJwks();
    jwk = find(jwksCache);
  }

  if (!jwk) {
    throw new ReleaseError('unknown_key');
  }

  return createPublicKey({ key: jwk, format: 'jwk' });
};

// A signature unlocks content once: replays of the same JWT are refused.
// In memory for this example, use a shared store (e.g. Redis with the JWT
// expiry as TTL) in production.
const usedJtis = new Set<string>();

/**
 * Verifies a release signature and checks that it was issued by Poool,
 * for this app, for this very article, and that it was never used before.
 */
export const verifyReleaseSignature = async (
  signature: string | undefined,
  itemId: string,
): Promise<ReleaseClaims> => {
  if (!signature) {
    throw new ReleaseError('missing_signature');
  }

  const decoded = jwt.decode(signature, { complete: true });

  if (!decoded) {
    throw new ReleaseError('malformed_signature');
  }

  let claims: ReleaseClaims;

  try {
    claims = jwt.verify(signature, await getPublicKey(decoded.header.kid), {
      algorithms: ['RS512'],
      issuer: 'poool',
      audience: process.env.NEXT_PUBLIC_POOOL_ID,
    }) as ReleaseClaims;
  } catch (e) {
    if (e instanceof ReleaseError) {
      throw e;
    }

    throw new ReleaseError(e instanceof jwt.TokenExpiredError
      ? 'expired_signature'
      : 'invalid_signature');
  }

  if (claims.ver !== 1) {
    throw new ReleaseError('unsupported_version');
  }

  // The signature is bound to the article the reader was served
  if (claims.iid !== itemId) {
    throw new ReleaseError('wrong_article');
  }

  if (usedJtis.has(claims.jti)) {
    throw new ReleaseError('already_used');
  }

  usedJtis.add(claims.jti);

  return claims;
};
