## 1. Red

- [x] 1.1 Playwright: a normal visit makes no request to the panel; the panel link with a valid token requests and runs the script once; a stored token loads it; an invalid token does not; a `404` from the panel keeps the sign-in page.
- [x] 1.2 Run the tests and confirm they fail for the missing loader.

## 2. Green

- [x] 2.1 Inline loader in `index.html`.

## 3. Refactor

- [x] 3.1 Remove duplication without changing behavior.

## 4. Closing

- [x] 4.1 Gates: `pnpm format:check`, `pnpm verify`, `pnpm build`, the new end-to-end spec and the sign-in specs.
- [x] 4.2 `docs/changes/citi-homologation-panel.md` from the template.
