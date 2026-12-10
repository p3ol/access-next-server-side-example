# @poool/access-next-server-side-example

> Next.js example of Poool Access with server side content locking, unlocked
> by a verified release signature

The full article never reaches the browser before release. When the paywall
releases the content, Poool sends a signed JWT (`releaseSignature`) with the
`release` event; the browser hands it to a server action, which verifies it
and only then returns the content.

See [Poool Access documentation](https://poool.dev/docs/access/javascript) for
more information.

## How it works

1. The page renders the article preview only, and configures Poool with
   `itemId` (the article id). Release signature must be enabled on the app using
    access 'next' render.
2. Poool serves a paywall. When it can release the content (gift, unlock,
   newsletter…), it issues a single-use release token, bound to this reader,
   this paywall display and this `itemId`.
3. On release, Poool signs the release from that token and the `release`
   event carries the signature. No signature is issued for a forced widget, a
   widget that cannot release, a missing `itemId`, an expired token or a token
   issued to another reader.
4. The server action ([app/signature.ts](app/signature.ts)) checks the
   signature before returning the content:
   - RS512 signature, with the public key matching its `kid` in the Poool
     JWKS;
   - `iss` is `poool`, `aud` is our app id, `exp` is not passed;
   - `ver` is `1`;
   - `iid` is the requested article: a signature cannot unlock another one;
   - `jti` was never used before: a signature unlocks content once.

### Release signature claims

| Claim | Meaning |
|---|---|
| `ver` | Format version (`1`) |
| `iss` / `aud` | Issuer (`poool`) and app bundle id |
| `iid` | Released item (`itemId` config) |
| `action` | Widget that was served |
| `hit` | Paywall display the release comes from |
| `sub` | Reader: hashed custom reader id, or Poool reader id |
| `jti` | Unique signature id |
| `iat` / `exp` | Issue and expiry dates (expiry set in the app settings) |

## Demo

The article page has shortcuts to show each case:

- **Regular scenario**: the scenario's widget is served, the release is
  signed, verified, and the content is unlocked. The panel below the article
  shows the verified claims.
- **Forced widget (unlock)**: the widget is forced client side, Poool does
  not sign the release and the content stays locked.
- **Without itemId**: no `itemId`, no signature.
- **New reader**: forgets the Poool reader, so the scenario starts over from
  its first action.

## Run

Requirements: Node >= 22.15 and Yarn.

1. In the Poool dashboard, enable the release signature on your app.
2. Copy `.env.example` to `.env` and set `NEXT_PUBLIC_POOOL_ID` to your app id.
3. Pick how the server gets the public key used to verify signatures:
   - **JWKS (recommended)**: create an API token in the dashboard with the
     `api.access` scope (read), then set `POOOL_API_URL` and `POOOL_PAT`.
     Keys are fetched from the Poool API and picked by the `kid` of each
     signature, so key rotation needs no change here. An unknown `kid`
     fetches the keys again, at most once a minute.
   - **Hardcoded key**: set `POOOL_PUBLIC_KEY` to the app public key (base64
     DER, without PEM header/footer). It takes precedence over the JWKS.
4. `yarn install && yarn dev`, then open <http://localhost:3000>.
