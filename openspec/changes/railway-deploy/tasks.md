## 1. Specification

- [x] 1.1 Write the proposal (`skip_specs: true`: delivery only).
- [x] 1.2 Run `openspec validate railway-deploy --strict --no-interactive`.
  - `Change 'railway-deploy' is valid`.

## 2. Red

- [x] 2.1 Write delivery tests for the `/api/` proxy (`tests/delivery/nginx-config.test.ts`) and confirm they fail against the template without the `/api/` block.
  - The template was first written together with its tests; the cycle was redone on request.
  - `2 failed | 3 passed (5)`: `an /api/ location: expected null not to be null`; the three `.mjs` tests keep passing.
- [x] 2.2 Write delivery tests for the image (`tests/delivery/dockerfile.test.ts`): the template is rendered from `/etc/nginx/templates/` and the `VITE_*` build arguments are declared before `pnpm build`. Confirm they fail against the `develop` Dockerfile.
  - The first version failed against the correct Dockerfile too (template literals lost their backslashes; `\s*$` crossed CRLF lines). Fixed with `String.raw` and explicit line endings: it passes against the branch Dockerfile.
  - Against the `develop` Dockerfile: `2 failed (2)` — `COPY nginx.conf /etc/nginx/conf.d…` does not match the template copy, and `ARG VITE_APP_NAME: expected -1 to be greater than -1`.

## 3. Green

- [x] 3.1 Restore the `/api/` proxy in `nginx.conf.template`, and in the Dockerfile the `VITE_*` arguments, `API_UPSTREAM`, `NGINX_ENTRYPOINT_LOCAL_RESOLVERS` and the template copy. Add `railway.json`.
  - Confirmed by Lucas before Green. Identical to the reviewed implementation; tests unchanged. `tests/delivery` → `7 passed (7)`.

## 4. Refactor and verification

- [x] 4.1 Extract `tests/delivery/read-repository-file.ts` (repository root and LF line endings) for both delivery tests; each keeps its own comment rule (nginx: from `#` anywhere; Dockerfile: whole lines).
  - Confirmed by Lucas. `tests/delivery` → `7 passed (7)`.
- [x] 4.2 Build the image and, with the API image, sign in through `/api/` on the web origin.
  - `/health.json` 200, SPA route 200, login → 200 with `__Host-session; HttpOnly; Secure; SameSite=Strict`, wrong password → 401.
- [x] 4.3 Run `pnpm format:check`, `pnpm verify` and `pnpm build`.
  - Prettier, typecheck, lint, OpenSpec 22/22, skills and build passed; 1328 tests pass. `src/app/user-administration-review.test.tsx` ("Gerando…" invitation dialog) failed intermittently (2 of 4 runs); it is not touched by this change.
- [ ] 4.4 Write `docs/changes/railway-deploy.md` from the template before archiving.
