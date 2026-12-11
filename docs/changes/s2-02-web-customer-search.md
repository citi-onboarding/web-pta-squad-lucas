---
change_id: s2-02-web-customer-search
date: 2026-12-05
status: in-progress
owners: [Benjamim Bahia]
tags: [customers, clientes, f04, s2-02]
related_adrs: []
openspec_change: openspec/changes/s2-02-web-customer-search/
---

# Customer search and customer card

> **In progress.** Automated tests use a simulated API. The manual check against the real backend and the GIF are still pending. The change is not archived: archiving waits for the merge and for the explicit confirmation of the developer.

## Objective

Let sellers, the sales manager and finance find a customer and see whether a new order can be started and what is overdue (task S2-02, F04).

## Change made

- New `customers` feature (types, api, queries, rules, texts and components).
- `/clientes` now shows the customer search (`customers-route.tsx`, through `role-page.tsx`).
- New route `/clientes/:id` with the customer card (`customer-detail-route.tsx`, `router.tsx`).
- Tests: `customers-search.test.tsx`, `customer-card.test.tsx`, `e2e/customers.spec.ts`; the placeholder case of `/clientes` in `internal-frame.test.tsx` moved to another page.
- No new dependency. Money uses `formatCents` from `src/shared/lib/format-cents.ts` (design D5); the CNPJ and date formatters are local copies.
- Restyle of the customer card from the approved prototype (option A), with brand, surface and status colors added as theme tokens in `src/shared/styles/globals.css`.
- Credit usage bar: pure function `creditUsage`, `credit-usage-bar.tsx`, texts `creditUsageMessage` and `creditUsageSummary`; tests `credit-usage.test.ts` and `customer-credit-usage.test.tsx`.
- Credit amounts that never wrap, with one, two or four tiles to a row by the width of the card.
- Review fixes: an explicit list of the roles that see the seller (design D7) and the failure kept on screen during a retry (D8, `use-kept-failure.ts`).
- Correction review fixes (tasks 5): merge of `develop` (the dashboard of #20 and `/clientes` share `role-page.tsx`); the search passes the query abort signal to the request; the committed percent is rounded down below the limit; the local `formatCents` copy was removed; a characterization test of the sync badge on the card; D9 records why `isTransient` is not shared with `orders`.

ADR: none (design D6). The change is local and reversible, adds no dependency and changes no boundary.

## Resulting behavior

- `SELLER`, `MANAGER` and `FINANCE` search and open cards. Other roles are told they have no access and no customer request is made.
- The search runs 300 ms after typing stops, or on Enter, from 2 up to 100 characters. The request for a text that is no longer searched is cancelled. It shows at most the 20 results the server returns, and asks to refine when exactly 20 come back.
- The text is kept in `?q=`, replacing the history entry; "Voltar à busca" returns to it.
- The seller is shown to `MANAGER` and `FINANCE` only.
- The card is requested again on every opening and shows identity, credit, overdue receivables and "Risco de perda" ("Ainda não disponível.").
- "Novo pedido" opens `/pedidos/novo?clienteId=<id>` when the server allows it. Otherwise it is focusable, marked unavailable and described by one reason: the customer is blocked, inactive or a prospect, or finance does not build orders. For `customer-not-active` on an `ACTIVE` customer, which is not expected, the reason is neutral.
- Failures show a text chosen by the client, never server text.
- While a retry is in flight, the failure, its reason and "Tentar novamente" stay on screen and the pending message is shown. The action keeps the focus, is `aria-disabled` and ignores activation (D8).
- Layout (U13): navy header with the name, "Código" and "Situação" chips and "Novo pedido", with the disabled reason below; "Crédito" tiles and bar; CNPJ, Cidade/UF, Segmento and, when shown, Vendedor; overdue table; risk card. The search results table shares the new table style.
- Usage bar (U14): shown under the credit tiles only for a limit above zero, empty when nothing is committed. Open and overdue parts with a legend and a spoken description "<N>% do limite de crédito está comprometido: <open> em aberto e <overdue> vencido". N is rounded down, so 100 appears only when open plus overdue reach the limit; above the limit the parts fill the bar in proportion and N stops at 100; negative amounts count as zero; a nonzero open part is at least 4 px.
- Visible percentage (U15): "<N>% do limite comprometido" at the end of the legend row, wrapping under it when narrow, with the same N as the description and available to assistive technology.
- No credit amount wraps, up to -R$ 99.999.999,99: one tile to a row below 480 px of card width, two from 480 px, four from 896 px, and the value size follows the tile (22 px at most, 24 px for "Crédito disponível").

### UI decisions

U1 to U12 of the design were approved as proposed, plus the local copies of the formatters and the message at exactly 20 results: debounce and minimum (U1), states and their texts (U2), columns (U3), status labels (U4), negative credit with a text besides the color (U5), overdue table (U6), disabled reasons (U7), reserved risk space (U8), keyboard and screen readers (U9), 404, 401 and 403 (U10), `?q=` (U11) and seller on the card (U12). The details are in `design.md`.

U13 (card layout), U14 (usage bar) and U15 (visible percentage) were added with the restyle.

Added to the specification during the cycles: the result count text, the search answer outside the contract, the card labels and section headings, the card loaded on every opening, and the neutral reason for an `ACTIVE` customer.

## Impact

- **Privacy:** the searched text, which can be a company name or a CNPJ, stays in the browser history and may reach a web server access log when an address with `?q=` is loaded directly. Accepted with U11.
- **Cache:** answers are keyed by user and role.
- **Deploy:** only after the backend routes are published. Rollback is reverting the change; nothing is stored.

### Dependency on the backend change

The two routes come from the backend change `s2-02-customer-search` (backend PR #27, merged into `develop`). A later change there to any point below may require a change here.

- The response shapes, taken from its `openapi.json`.
- `newOrder`: the published schema allows `allowed: false` without a reason; the web follows the backend specification and requires one, so such an answer shows the failure message.
- `risk` has no published shape and is not read.

### Unconfirmed backend assumptions

None of A1 to A10 of the backend design is confirmed by the squad lead for this change.

| Assumption | Content                                                                                                                                                                                                                  | Effect on the web                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| A1         | `SELLER`, `MANAGER`, `FINANCE` call both routes; `ADMIN` gets `403`                                                                                                                                                      | Same roles offered by the screens                                                                |
| A2         | A customer without a seller is visible only to `MANAGER` and `FINANCE`                                                                                                                                                   | "Sem vendedor" and the ERP seller name                                                           |
| A3         | At most 20 results, ordered by name then code, no pagination                                                                                                                                                             | Order kept as received; refine message at 20                                                     |
| A4         | Empty lists the customers (at most 100); a text of 1 or more characters is searched (the backend minimum was 2 and was lowered to 1); over 100 returns `400`                                                             | The web requests empty, or from 1 to 100                                                         |
| A5         | The name matches by part, the customer code by its start, and the CNPJ by the start of its digits, only for a text of digits and `. / -`; the CNPJ rule was "4 or more digits anywhere" before the backend prefix search | A text of digits may match by name, code and CNPJ at once; past 20, the one wanted may be missed |
| A6         | Paid receivables are not shown                                                                                                                                                                                           | Only overdue receivables are listed                                                              |
| A7         | A receivable due today is open, not overdue                                                                                                                                                                              | List and delay shown as received                                                                 |
| A8         | `FINANCE` never orders; otherwise only a non-`ACTIVE` status disables                                                                                                                                                    | Source of the disabled reasons                                                                   |
| A9         | Only the search rejects unknown query parameters                                                                                                                                                                         | The web sends only `q`                                                                           |
| A10        | The name search does not fold accents                                                                                                                                                                                    | Hint "Digite os acentos como no cadastro."                                                       |

### Known limits

- Receivables issued before 2026-10-01 are missing from the backend copy; the card does not warn.
- Zero or negative receivable amounts are shown as received.
- The card reflects the last ERP synchronization.
- With four tiles to a row, the amounts are about 18.5 px, so "Crédito disponível" stands out by its tint and border, not by size.
- The one-line amounts were measured on a scratch page with the same CSS and font, not on the running app; no automated test covers layout widths.
- Exactly 20 matches also show the refine message.
- A `401` while the session still holds shows the failure message with the server-failure reason and "Tentar novamente"; the wording does not mention the session. No code change.
- The `?q=` term is part of the page address, so it can reach other servers in the `Referer` header. The repository sets no `Referrer-Policy`. The usual browser default (`strict-origin-when-cross-origin`) sends other origins only the origin, but sends the full address to the same origin, and an older browser or another policy may send it further. Mitigation, not applied: set `Referrer-Policy` where the application is served (`nginx.conf`).
- `isTransient` exists twice, in `customers` and in `orders`, on purpose (design D9): for orders an answer off contract may mean the send reached the server (RN-07), so the two rules are not merged.
- Only the search cancels a superseded request; the card request does not pass the abort signal.
- The result count and the other live regions were not verified with a real screen reader.

## Validations executed

### After the correction review

Run on 2026-12-06, Windows, on the branch `S2-02-review-fixes` (merge `01f1736` of `develop` plus the tasks 5 fixes).

| Command                                 | Result                                                                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `prettier --check --end-of-line auto .` | Passed                                                                                                                         |
| `pnpm typecheck`, `pnpm lint`           | Passed                                                                                                                         |
| `vitest run --coverage --maxWorkers=2`  | Passed. 939 tests in 86 files                                                                                                  |
| `pnpm verify`                           | **Failed** in `pnpm test`: 34 timeouts in triage tests with the machine under load; the same suite passed with 2 workers above |
| `pnpm skills:check`                     | Passed                                                                                                                         |
| `pnpm build`                            | Passed                                                                                                                         |
| `openspec validate --all --strict`      | Passed. 12 of 12                                                                                                               |
| `playwright test e2e/customers.spec.ts` | Passed. 6 tests, including 390 px and axe                                                                                      |

- Red: the abort test failed with the earlier request still not aborted, and the 99.6% case gave 100 instead of 99. The sync badge test on the card is a characterization test and passed at once.
- Green: customers test files 104 passed. The 66.7% case of `credit-usage.test.ts` now expects 66, following the rounded-down rule.
- Refactor: 133 tests of customers, dashboard and overdue customers passed.

### After the review fixes

Run on 2026-12-05, Windows, Node v24.22.1, at commit `b8fb1bc` with a clean tree.

| Command                                                | Result                                                                                                   |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `pnpm test`                                            | Passed. 833 tests in 83 files                                                                            |
| `pnpm typecheck`                                       | Passed                                                                                                   |
| `pnpm lint`                                            | Passed                                                                                                   |
| `prettier --check --end-of-line auto .`                | Passed                                                                                                   |
| `openspec validate s2-02-web-customer-search --strict` | Passed                                                                                                   |
| `pnpm verify`                                          | Passed. 833 tests; `spec:validate` 11 of 11; skills check passed                                         |
| `pnpm test:coverage`                                   | Passed. All files: 75.61% statements, 89.69% branches, 86.07% functions, 75.95% lines                    |
| Coverage of `src/features/customers`                   | 214 of 218 lines, 193 of 198 branches, 80 of 82 functions; `customers/lib` 100% statements, 98% branches |
| `pnpm build`                                           | Passed, with the chunk size warning                                                                      |
| `pnpm test:e2e`                                        | **Failed.** 123 passed, 1 failed, no retries (see below)                                                 |

- The failure is "Escape does not close the dialog while a new invitation is pending" (`e2e/review-fixes.spec.ts:114`): after three Escape presses the dialog was gone. It did not fail in the earlier full runs of this change. Measured afterwards by the developer (Windows, Node 24), run alone with `--repeat-each=5` together with the other Escape test: `develop` failed 9 of 10 and this branch 10 of 10. So the failure is not caused by this branch. Its cause was not found and it is not fixed here.
- The keyboard-only triage test that failed on 2026-12-04 passed in this run.
- `pnpm format:check` without `--end-of-line auto` was not run again.

#### Red, Green and mutation checks

- Red (`e472114`): 8 failed, 70 passed in `customer-card.test.tsx`, `customers-search.test.tsx` and `sees-sellers.test.ts`. The 8 are 4 cases of roles outside the list and 4 of the retry in flight (1 card, 3 search). Reproduced on 2026-12-05 from an export of that commit.
- Green (`b8fb1bc`): customers test files 101 passed; `pnpm test` 833.
- Mutation, guard of the retry action removed: the search test "makes no second request when the action is activated again in flight" **still passed**. Without earlier data the request in flight is reused, so that test does not prove the guard.
- Mutation, same guard, new card test with earlier data: failed, "requests made by activating the retry twice and pressing Enter: expected 3 to be 1".
- Mutation, `kept.retrying` removed from the pending condition of the search: the automatic refetch test failed, "Unable to find an element with the text: Buscando clientes…".
- The first wording of D8 said a second `refetch` would cancel the first. That holds only with earlier data; D8 and the code comment were corrected.

#### Characterization tests (passed when written, not Red evidence)

- In the Red commit: receivables in the order received when no column is sorted; no earlier value on a card opened again with `403`, and with `401`; Enter key in the search field; answers out of order; no earlier row after `403` for another text, after `403` for a text answered before, and after `401`. The stricter server-text assertions and the cases of the three listed roles also passed.
- In the Green commit: retry failing again with a different failure (card and search); double activation on a card with data; pending message during an automatic refetch.

### After the restyle and the usage bar

Run on 2026-12-05, Windows, Node v24.22.1, with the visible percentage Green staged on top of commit `059cee7`.

| Command                                                | Result                                    |
| ------------------------------------------------------ | ----------------------------------------- |
| `pnpm test`                                            | Passed. 810 tests in 82 files             |
| `pnpm typecheck`                                       | Passed                                    |
| `pnpm lint`                                            | Passed                                    |
| `openspec validate s2-02-web-customer-search --strict` | Passed                                    |
| `prettier --check --end-of-line auto .`                | Passed                                    |
| `playwright test e2e/customers.spec.ts`                | Passed. 6 tests, including 390 px and axe |

`pnpm verify`, `pnpm test:coverage` and the full e2e suite were not run again; the results below are from before the restyle.

### Before the restyle

Run on 2026-12-04, Windows, Node v24.22.1 (the repository asks for Node 22; not checked there), at commit `b84b8c4`.

| Command                                                | Result                                                                                                                                 |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm typecheck`                                       | Passed                                                                                                                                 |
| `pnpm lint`                                            | Passed                                                                                                                                 |
| `pnpm test`                                            | Passed. 791 tests in 80 files                                                                                                          |
| `pnpm verify`                                          | Passed. 791 tests; `spec:validate` 11 of 11; skills check passed                                                                       |
| `pnpm test:coverage`                                   | Passed. 791 tests; 75.25% statements, 89.27% branches, 85.9% functions, 75.56% lines; `customers/lib` 100% statements, 96.66% branches |
| `pnpm build`                                           | Passed, with the chunk size warning                                                                                                    |
| `openspec validate s2-02-web-customer-search --strict` | Passed                                                                                                                                 |
| `pnpm spec:validate` (`--all`)                         | Passed. 11 of 11                                                                                                                       |
| `pnpm test:e2e`                                        | **Failed.** 123 passed, 1 failed (see below)                                                                                           |
| `pnpm format:check`                                    | **Failed** on 396 files                                                                                                                |
| `prettier --check --end-of-line auto .`                | Passed, so the differences above are line endings of this CRLF checkout                                                                |

- The e2e failure is "completes the triage and the choice with the keyboard only" (`e2e/document-triage.spec.ts:238`): the file chooser did not open after Enter on the focused file input, and the test timed out at 30 s. Run alone with `--repeat-each=5`, it passed 4 times and failed once, so it is intermittent. This branch does not change that spec, `src/features/document-triage` or `src/shared`. Cause not investigated; not checked on `develop`.
- The 6 tests of `e2e/customers.spec.ts` passed in that run.
- Card tests also ran in `America/Los_Angeles` and `Pacific/Kiritimati` during cycle 2.
- All evidence is against a simulated API (MSW and Playwright stubs). It does not prove cookies, portfolio, real data or timing.

### Pending

- Manual check against the running backend with a seller, a manager and a finance user, including how fast the search feels.
- GIF of a seller search and a manager search, with fictitious data, kept outside the repository.

## Related artifacts

- `openspec/changes/s2-02-web-customer-search/` (proposal, specification, design, tasks)
- Backend change `s2-02-customer-search`
- ADR: none

## Usage

Sign in as a seller, manager or finance user, open "Clientes", type a name, code or CNPJ, and open a result.

## Implementation notes

- Node v24.22.1 was used; the repository requires 22.
- The test for answers arriving out of order is a characterization test, not Red evidence. The others are listed under "Validations executed".
- `format:check` fails on this CRLF checkout; the check with `--end-of-line auto` passes. CI has the final word.
- STOP checkpoints were not done as the rules describe: after the plan, each phase was confirmed in advance and its explanation was followed by the work without waiting.
- Two tests were added in Green commits, not in the Red: the search answer outside the contract (`e5d1ced`) and the card loaded on every opening (`c22cde4`). Both failed before the code only because the screen was missing. The second was then checked by removing `refetchOnMount` or the pending guard, which makes it fail.
- Not Red evidence: the `ACTIVE` with `customer-not-active` test (`b84b8c4`) is a characterization test and passed at once; the `ADMIN` refusal on `/clientes` already passed in the first Red.
- Commits: `0d17620` (specification), `ee51420`, `e5d1ced`, `9cc3908` (cycle 1), `f6e3e3c`, `c22cde4`, `b84b8c4` (cycle 2).
- Restyle and usage bar commits: `9ddbf35` (restyle), `831499f`, `cb08739` (share), `28581b7`, `757c8dc` (bar), `9e25a1d` (refactor), `4b4ebc3` (one-line amounts), `059cee7` (visible percentage Red), `9592b4c` (visible percentage Green).
- Review fix commits: `e472114` (Red), `b8fb1bc` (Green). No Refactor: the only duplication found, `isTransient`, differs between its two copies.
- Four characterization tests were added in the review-fix Green commit, after the code.
- The `creditUsageSummary` text entry went into the visible percentage Red commit, with its specification.
