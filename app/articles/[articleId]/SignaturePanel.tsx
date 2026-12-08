'use client';

import type { ReleaseClaims, ReleaseRefusal } from '~/signature';

export type ReleaseState =
  | { status: 'locked' }
  | { status: 'verifying'; widget?: string }
  | { status: 'unlocked'; claims: ReleaseClaims; content: string }
  | { status: 'refused'; reason: ReleaseRefusal | 'not_found' };

const REFUSALS: Record<ReleaseRefusal | 'not_found', string> = {
  missing_signature: 'No signature received: Poool did not authorize this ' +
    'release (forced widget, widget that cannot release, missing itemId or ' +
    'refused release token).',
  malformed_signature: 'The signature is not a valid JWT.',
  unknown_key: 'No key in the JWKS matches the signature kid.',
  invalid_signature: 'Invalid signature: wrong key, issuer or app.',
  expired_signature: 'Expired signature: verified too long after the release.',
  unsupported_version: 'Unsupported signature format (version is not 1).',
  wrong_article: 'Signature issued for another article.',
  already_used: 'Signature already used (replayed jti).',
  not_found: 'Article not found.',
};

const CLAIMS: [keyof ReleaseClaims, string][] = [
  ['ver', 'Format version'],
  ['iss', 'Issuer'],
  ['aud', 'App (bundle id)'],
  ['iid', 'Article (itemId)'],
  ['action', 'Served widget'],
  ['hit', 'Paywall display (hit)'],
  ['sub', 'Reader'],
  ['jti', 'Unique id'],
  ['iat', 'Issued at'],
  ['exp', 'Expires at'],
];

const format = (key: keyof ReleaseClaims, value: unknown) =>
  (key === 'iat' || key === 'exp') && typeof value === 'number'
    ? new Date(value * 1000).toLocaleTimeString()
    : String(value ?? '—');

const SignaturePanel = ({ release }: { release: ReleaseState }) => (
  <aside className="my-10 rounded-lg border border-gray-300 p-5 text-sm">
    <h2 className="mb-3 text-lg font-bold">Release signature</h2>

    { release.status === 'locked' && (
      <p className="text-gray-600">
        Content locked, waiting for the paywall to release it.
      </p>
    ) }

    { release.status === 'verifying' && (
      <p className="text-gray-600">
        <code>{ release.widget }</code> release received, verifying the
        signature on the server…
      </p>
    ) }

    { release.status === 'refused' && (
      <>
        <p className="mb-1 font-semibold text-red-700">
          ❌ Content not unlocked
        </p>
        <p>{ REFUSALS[release.reason] }</p>
        <p className="mt-1 text-gray-500"><code>{ release.reason }</code></p>
      </>
    ) }

    { release.status === 'unlocked' && (
      <>
        <p className="mb-3 font-semibold text-green-700">
          ✅ Signature verified, content unlocked by the server
        </p>
        <table className="w-full">
          <tbody>
            { CLAIMS.map(([key, label]) => (
              <tr key={key} className="border-t border-gray-200">
                <td className="py-1 pr-4 text-gray-600">{ label }</td>
                <td className="py-1 pr-4"><code>{ key }</code></td>
                <td className="break-all py-1">
                  <code>{ format(key, release.claims[key]) }</code>
                </td>
              </tr>
            )) }
          </tbody>
        </table>
      </>
    ) }
  </aside>
);

export default SignaturePanel;
