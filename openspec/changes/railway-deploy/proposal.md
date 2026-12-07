## Why

The web app is going to production on Railway from the `main` branch, next to
the API. The API session cookie is `SameSite=Strict`, and two
`*.up.railway.app` services are different sites (it is a public suffix), so a
browser would never send that cookie from the web origin to the API origin.

## What Changes

- nginx proxies `/api/` to the API (`API_UPSTREAM`, e.g. the API's Railway
  private address), so the browser calls the API on the web's own origin and the
  session cookie stays first-party. The upstream is resolved per request, so a
  redeployed API is found again without restarting the web.
- `nginx.conf` becomes `nginx.conf.template`, rendered by the nginx image
  entrypoint, which also provides the container's DNS resolvers.
- The Dockerfile declares the `VITE_*` build arguments, so Railway embeds the
  production values in the bundle.
- Add `railway.json`: Dockerfile build and health check on `/health.json`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None: static delivery and deployment only, no user-visible behavior changes
(`skip_specs: true`).

## Impact

- Production sets `VITE_API_URL` to the web's own public URL.
- Security: the session cookie keeps `SameSite=Strict`; no CORS is needed in
  production; no secret enters the bundle.
- Local development is unchanged (`pnpm dev` still calls the API directly).
- Out of scope: the mobile app and custom domains.
