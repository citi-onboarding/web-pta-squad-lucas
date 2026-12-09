---
change_id: s3-12-web-csv-export
date: 2026-12-09
status: in-progress
owners: []
tags: [customers, orders, csv-export]
related_adrs: []
openspec_change: openspec/changes/s3-12-web-csv-export/
---

# CSV export link on the customer search and "Meus pedidos"

## Objective

Let the people who read the customer list and their own order list take it into a spreadsheet. The web only adds the "Exportar CSV" link; the two CSV routes belong to the back end (task S3-12, another repository and pull request).

> **Merge order: this web change MUST NOT be merged before the back end pull request that creates `GET /api/v1/customers/export` and `GET /api/v1/orders/mine/export`.** Before it, both links lead to a `404`.

## Change made

- `src/shared/lib/api/create-client.ts` exports `createApiUrl(baseUrl, path, params)`, built on the client's own path guard and parameter rules (relative paths only, no empty value). `src/shared/lib/api/client.ts` adds `browserApiUrl(path, params)`, which uses `env.VITE_API_URL`. `ApiClient` is unchanged.
- `src/shared/components/export-csv-link.tsx` adds `ExportCsvLink` (an anchor with `href` and `download`, transparent with white text and border for the navy header, white focus ring). It is shared because two features need it and a feature must not import another.
- `src/shared/components/section-header.tsx` takes an optional `action`, rendered after the aside; without it the header renders as before.
- `src/features/customers/api/search-customers.ts` adds `customersExportUrl(text)`: `api/v1/customers/export`, with `q` only for a non-empty text. `customer-search-page.tsx` places the link in the header of the block with the applied text of the list on screen.
- `src/features/orders/api/tracked-order-endpoints.ts` extracts the list's parameters into one function used by `getTrackedOrders` and by the new `trackedOrdersExportUrl(filters)`, so the export cannot drift from the list; the export never carries a cursor. `my-orders-page.tsx` places the link in the header of the "Pedidos" block with the filters it already derived from the address.
- The existing end-to-end test "reaches the filters, the table, each order and Carregar mais in reading order" now expects the export link before "Cliente", because it is a new focusable element in the header.

## Resulting behavior

- **Customers (`/clientes`):** with no text, the link is `<API>/api/v1/customers/export`; with a text, `…?q=<text>` (encoded). It follows the text of the results on screen: a too-short text keeps the link of the results still shown.
- **Orders (`/pedidos`):** the link is `<API>/api/v1/orders/mine/export`, with `customerId` and `status` only when applied, the same values the list request sends; loading more pages does not change it.
- **States:** the link is shown only while at least one row is on screen. It is absent while loading, after a failure or a refused session, and on the empty states. Hiding was chosen over disabling: a link has no `disabled` state, and a visible link always points to what is on screen.
- **Roles:** the pages stay the guard. `SELLER`, `MANAGER` and `FINANCE` get the link on `/clientes`; `SELLER` and `MANAGER` on `/pedidos`; `ADMIN` (customers) and `FINANCE` (orders placeholder) get none.
- **Accessibility:** a link named "Exportar CSV", reached with Tab, activated with Enter, with a 2 px focus outline; axe finds no violation on the two screens with the link shown (light and dark scans of the existing specs included). The link comes before the search field and the filters in the keyboard order. White text on the header measures 15.97:1 in the light theme and 13.63:1 in the dark one.
- **Layout:** the link is in the navy header of the list, 16 px after the count, with no row of its own; on a narrow screen it goes under the count. In "Meus pedidos" the count is hidden while more pages exist, and the link sits alone on the right.

## Impact

- **Back end:** consumes two routes it must create, with the parameter names the list routes already use. Because browsers ignore `download` when the API address differs from the page's, the back end must answer `Content-Disposition: attachment`. The cookie reaches the API on that navigation only if its `SameSite` setting allows a top-level `GET`; not verifiable from this repository.
- **Security:** no `VITE_*` variable, secret or header was added. The address is the base already in `VITE_API_URL` plus a relative path, so the cookie is only sent to the API's own address.
- **Tests changed:** one existing end-to-end expectation (keyboard order of "Meus pedidos"), described above. No other test changed.
- **Out of scope:** `.xlsx`, other screens, download error handling beyond the browser, the document triage, the one-character search rule.

## Validations executed

Run on 2026-12-09, Windows, Node 24.22.1 (the repository asks for Node 22), pnpm 12.5.1, branch `S3-12-csv-export`. Without a pause between phases, as agreed with the project owner for this change; the evidence rule was kept.

| Phase    | Command                                                                                                                                                                                                                                                                                             | Result                                                                                                                                                                                                                                                                                                       |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Red      | `pnpm exec vitest run src/shared/lib/api/create-api-url.test.ts src/shared/components/__tests__/export-csv-link.test.tsx src/app/customers-export.test.tsx src/app/my-orders-export.test.tsx`                                                                                                       | 4 files failed; 28 tests failed, 10 passed (38). Failures: "Unable to find role=link and name Exportar CSV" (20 screen tests), `createApiUrl`/`browserApiUrl` is not a function (8), and `export-csv-link.test.tsx` could not resolve `../export-csv-link`. The 10 passes are the "link not offered" guards. |
| Red      | `vite build` and `vite preview` (the full `pnpm build` cannot pass before Green, because `tsc` rejects the imports of the new tests), then `VITE_API_URL=http://127.0.0.1:1/ pnpm exec playwright test e2e/customers.spec.ts e2e/my-orders.spec.ts -g "CSV export\|reaches the filters, the table"` | 3 failed, 2 passed: link not found in the customers and orders flows, and the keyboard order missing the link; the two "not offered" cases pass as guards.                                                                                                                                                   |
| Green    | the same `vitest run` as Red                                                                                                                                                                                                                                                                        | 4 files passed; 42 of 42 tests (the 4 tests of the link component now load).                                                                                                                                                                                                                                 |
| Green    | the same `playwright test`, with the full `pnpm build` starting the server                                                                                                                                                                                                                          | 5 of 5 passed.                                                                                                                                                                                                                                                                                               |
| Green    | temporary mutations, restored byte for byte (link built from the typed text; export without `status`)                                                                                                                                                                                               | 4 of the 30 screen tests failed with the mutations and 30 of 30 passed after restoring.                                                                                                                                                                                                                      |
| Refactor | `pnpm exec vitest run src/shared/lib/api src/shared/components src/app/customers-export.test.tsx src/app/my-orders-export.test.tsx src/app/customers-search.test.tsx src/app/my-orders.test.tsx src/features/orders src/features/customers`                                                         | 27 files, 309 of 309 passed; `pnpm typecheck` and `pnpm lint` exit 0.                                                                                                                                                                                                                                        |
| Refactor | `VITE_API_URL=http://127.0.0.1:1/ pnpm exec playwright test e2e/customers.spec.ts e2e/my-orders.spec.ts`                                                                                                                                                                                            | 32 of 32 passed (1.1 min).                                                                                                                                                                                                                                                                                   |
| Gates    | `pnpm verify`                                                                                                                                                                                                                                                                                       | exit 0: 154 files, 2375 of 2375 tests; OpenSpec 29 of 29 items; skills check passed.                                                                                                                                                                                                                         |
| Gates    | `pnpm test:coverage`                                                                                                                                                                                                                                                                                | exit 0: 2375 of 2375; statements 84.93%, branches 92.93%, functions 91.07%, lines 85.31%.                                                                                                                                                                                                                    |
| Gates    | `pnpm build`                                                                                                                                                                                                                                                                                        | exit 0.                                                                                                                                                                                                                                                                                                      |
| Gates    | `pnpm exec prettier --check --end-of-line auto .`                                                                                                                                                                                                                                                   | all matched files use Prettier code style. `pnpm format:check` without `--end-of-line auto` reports 815 files on this Windows checkout (line endings), including files this change did not touch.                                                                                                            |
| Spec     | `pnpm exec openspec validate s3-12-web-csv-export --strict --no-interactive`                                                                                                                                                                                                                        | valid.                                                                                                                                                                                                                                                                                                       |

Second pass, the same day, when the project owner moved the link into the list header. The rows above describe the first layout.

| Phase | Command                                                                                                                      | Result                                                                                                                                                |
| ----- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Red   | `pnpm exec vitest run` on the link component and the two export screen files                                                 | 4 tests failed, 34 passed: the link is not inside the header band, and its ring is not white.                                                         |
| Red   | `VITE_API_URL=http://127.0.0.1:1/ pnpm exec playwright test e2e/customers.spec.ts e2e/my-orders.spec.ts`                     | 7 failed, 31 passed: the link below the header, and not reached before the search field or the filters. The two narrow-screen cases passed as guards. |
| Green | `pnpm exec vitest run src/shared/components`, the two export screen files, `customers-search.test.tsx`, `my-orders.test.tsx` | 164 of 164 passed.                                                                                                                                    |
| Green | the same `playwright test`                                                                                                   | 38 of 38 passed; contrast of the link text 15.97:1 (light) and 13.63:1 (dark) on both screens.                                                        |
| Gates | `pnpm verify`                                                                                                                | exit 0: 154 files, 2379 of 2379 tests; OpenSpec 29 of 29 items; skills check passed.                                                                  |
| Gates | the same `playwright test`; `openspec validate s3-12-web-csv-export --strict`; `prettier --check --end-of-line auto`         | 38 of 38 passed; valid; the changed files use Prettier code style.                                                                                    |

An earlier Red run also failed once on an existing axe scan of "Meus pedidos" that ran while the rows were still fading in; the scan now waits for the animations. `pnpm test:coverage` was not run again in this pass.

Tests corrected after being written, each found by running it: the Red run showed four "refuses the path" cases passing only because `createApiUrl` did not exist (now they require the client's error message); an orders test expected the wrong text for a refused session; an end-to-end locator matched two elements; a regular expression lost its `?` escape inside a template string; and the "too short text" test cleared the field first, which applies the empty text by an existing rule (it now replaces the text with one character, the scenario of the spec).

Not run: `pnpm test:e2e` for the whole suite (only the two specs of the two screens), `pnpm test:datetime-timezones`, the Docker image (no static delivery or Nginx change), and any check against the real back end (the routes do not exist yet).

## Related artifacts

- Proposal: `openspec/changes/s3-12-web-csv-export/proposal.md`
- Specifications: `openspec/changes/s3-12-web-csv-export/specs/customers/spec.md`, `openspec/changes/s3-12-web-csv-export/specs/orders/spec.md`
- Design: `openspec/changes/s3-12-web-csv-export/design.md`
- Tasks: `openspec/changes/s3-12-web-csv-export/tasks.md`
- ADR: Not applicable. The change adds one small shared component and one address helper, is local and reversible, and follows the existing rules; the criteria of `docs/adr/README.md` are not met.

## Usage

Open "Clientes" or "Meus pedidos", search or filter, and use "Exportar CSV" in the header of the list. The browser saves the file the back end sends. Nothing to configure: the address comes from `VITE_API_URL`.

## Implementation notes

- The back end pull request must be merged first (see Objective).
- The file is not downloaded by any test; the tests check the address of the link.
- The link is built when the page renders, from the values already on screen, so it needs no state of its own.
