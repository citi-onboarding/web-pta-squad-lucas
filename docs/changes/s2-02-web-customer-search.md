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
- No new dependency. The formatters of money, CNPJ and dates are local copies.
- Restyle of the customer card from the approved prototype (option A), with brand, surface and status colors added as theme tokens in `src/shared/styles/globals.css`.
- Credit usage bar: pure function `creditUsage`, `credit-usage-bar.tsx`, texts `creditUsageMessage` and `creditUsageSummary`; tests `credit-usage.test.ts` and `customer-credit-usage.test.tsx`.
- Credit amounts that never wrap, with one, two or four tiles to a row by the width of the card.

ADR: none (design D6). The change is local and reversible, adds no dependency and changes no boundary.

## Resulting behavior

- `SELLER`, `MANAGER` and `FINANCE` search and open cards. Other roles are told they have no access and no customer request is made.
- The search runs 300 ms after typing stops, or on Enter, from 2 up to 100 characters. It shows at most the 20 results the server returns, and asks to refine when exactly 20 come back.
- The text is kept in `?q=`, replacing the history entry; "Voltar à busca" returns to it.
- The seller is shown to `MANAGER` and `FINANCE` only.
- The card is requested again on every opening and shows identity, credit, overdue receivables and "Risco de perda" ("Ainda não disponível.").
- "Novo pedido" opens `/pedidos/novo?clienteId=<id>` when the server allows it. Otherwise it is focusable, marked unavailable and described by one reason: the customer is blocked, inactive or a prospect, or finance does not build orders. For `customer-not-active` on an `ACTIVE` customer, which is not expected, the reason is neutral.
- Failures show a text chosen by the client, never server text.
- Layout (U13): navy header with the name, "Código" and "Situação" chips and "Novo pedido", with the disabled reason below; "Crédito" tiles and bar; CNPJ, Cidade/UF, Segmento and, when shown, Vendedor; overdue table; risk card. The search results table shares the new table style.
- Usage bar (U14): shown under the credit tiles only for a limit above zero, empty when nothing is committed. Open and overdue parts with a legend and a spoken description "<N>% do limite de crédito está comprometido: <open> em aberto e <overdue> vencido". Above the limit the parts fill the bar in proportion and N stops at 100; negative amounts count as zero; a nonzero open part is at least 4 px.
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

### Dependency on the open backend pull request

The two routes come from the backend change `s2-02-customer-search`, whose pull request is not merged. A change there to any point below may require a change here.

- The response shapes, taken from its `openapi.json`.
- `newOrder`: the published schema allows `allowed: false` without a reason; the web follows the backend specification and requires one, so such an answer shows the failure message.
- `risk` has no published shape and is not read.

### Unconfirmed backend assumptions

None of A1 to A10 of the backend design is confirmed by the squad lead for this change.

| Assumption | Content                                                                | Effect on the web                                                        |
| ---------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| A1         | `SELLER`, `MANAGER`, `FINANCE` call both routes; `ADMIN` gets `403`    | Same roles offered by the screens                                        |
| A2         | A customer without a seller is visible only to `MANAGER` and `FINANCE` | "Sem vendedor" and the ERP seller name                                   |
| A3         | At most 20 results, ordered by name then code, no pagination           | Order kept as received; refine message at 20                             |
| A4         | Fewer than 2 characters returns an empty list; over 100 returns `400`  | The web requests only from 2 to 100                                      |
| A5         | 4 or more digits match anywhere in the CNPJ                            | A code search may bring other customers and, past 20, miss the exact one |
| A6         | Paid receivables are not shown                                         | Only overdue receivables are listed                                      |
| A7         | A receivable due today is open, not overdue                            | List and delay shown as received                                         |
| A8         | `FINANCE` never orders; otherwise only a non-`ACTIVE` status disables  | Source of the disabled reasons                                           |
| A9         | Only the search rejects unknown query parameters                       | The web sends only `q`                                                   |
| A10        | The name search does not fold accents                                  | Hint "Digite os acentos como no cadastro."                               |

### Known limits

- Receivables issued before 2026-10-01 are missing from the backend copy; the card does not warn.
- Zero or negative receivable amounts are shown as received.
- The card reflects the last ERP synchronization.
- With four tiles to a row, the amounts are about 18.5 px, so "Crédito disponível" stands out by its tint and border, not by size.
- The one-line amounts were measured on a scratch page with the same CSS and font, not on the running app; no automated test covers layout widths.
- Exactly 20 matches also show the refine message.
- A `401` while the session still holds shows the failure message with the server-failure reason and "Tentar novamente"; the wording does not mention the session. No code change.

## Validations executed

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
- The test for answers arriving out of order is a characterization test: it passed when written and is not Red evidence. So are the tests added after the Green: two of a retry that fails again with a different failure, one of a double activation on a card with data, and one of the pending message during an automatic refetch. The search test of a second activation has no earlier data, so it passes without the guard; the card test is the one that needs it.
- `format:check` fails on this CRLF checkout; the check with `--end-of-line auto` passes. CI has the final word.
- STOP checkpoints were not done as the rules describe: after the plan, each phase was confirmed in advance and its explanation was followed by the work without waiting.
- Two tests were added in Green commits, not in the Red: the search answer outside the contract (`e5d1ced`) and the card loaded on every opening (`c22cde4`). Both failed before the code only because the screen was missing. The second was then checked by removing `refetchOnMount` or the pending guard, which makes it fail.
- Not Red evidence: the `ACTIVE` with `customer-not-active` test (`b84b8c4`) is a characterization test and passed at once; the `ADMIN` refusal on `/clientes` already passed in the first Red.
- Commits: `0d17620` (specification), `ee51420`, `e5d1ced`, `9cc3908` (cycle 1), `f6e3e3c`, `c22cde4`, `b84b8c4` (cycle 2).
- Restyle and usage bar commits: `9ddbf35` (restyle), `831499f`, `cb08739` (share), `28581b7`, `757c8dc` (bar), `9e25a1d` (refactor), `4b4ebc3` (one-line amounts), `059cee7` (visible percentage Red).
