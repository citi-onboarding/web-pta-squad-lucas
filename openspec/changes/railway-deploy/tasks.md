## 1. Specification

- [x] 1.1 Write the proposal (`skip_specs: true`: delivery only).
- [x] 1.2 Run `openspec validate railway-deploy --strict --no-interactive`.

## 2. Delivery

- [x] 2.1 Turn `nginx.conf` into a template that proxies `/api/` to `API_UPSTREAM`.
- [x] 2.2 Declare the `VITE_*` build arguments and add `railway.json`.

## 3. Verification

- [x] 3.1 Build the image and, with the API image, sign in through `/api/` on the web origin.
- [x] 3.2 Run `pnpm format:check`, `pnpm verify` and `pnpm build`.
- [ ] 3.3 Write `docs/changes/railway-deploy.md` from the template before archiving.
