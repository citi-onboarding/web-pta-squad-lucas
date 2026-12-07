---
change_id: s2-08-overdue-customers
date: 2026-12-01
status: in-progress
owners: [Gabriel Stamford]
tags: [overdue-customers, painel, f14, rn-13, s2-08]
related_adrs: [ADR-0001, ADR-0003]
openspec_change: openspec/changes/s2-08-overdue-customers/
---

# Overdue customers tab on the commercial dashboard

> **Web frontend of F14 (`S2-08`).** Replaces the `/painel` placeholder with the "Clientes em atraso" commercial dashboard view backed by `GET /api/v1/overdue-customers` from `backend-pta-squad-lucas`.

## Objective

Give Finance (`Sérgio`) and Commercial Management (`Fernanda`) an immediate, ranked view on `/painel` of customers with unpaid past-due receivables from longest delay to shortest, with KPI summary cards, search, seller portfolio filtering, and inline row expansion showing each customer's overdue titles (`Título`, `Vencimento`, `Atraso`, `Valor`).

## Change made

- Added the isolated feature `src/features/overdue-customers/`:
  - `types/overdue-customer.ts`: runtime Zod schemas (`overdueCustomersResponseSchema`, `overdueCustomerSchema`, `overdueReceivableSchema`, `overdueSellerSchema`) validating integer cents, positive `daysLate`, and `YYYY-MM-DD` calendar strings at the API boundary.
  - `api/get-overdue-customers.ts` & `queries/overdue-customers-query.ts`: injected `ApiClient` fetcher calling `api/v1/overdue-customers` (with optional `?sellerId=`) and TanStack Query options keyed by `["overdue-customers", { sellerId }]`.
  - `lib/format-cents.ts` & `lib/format-due-date.ts`: BRL currency formatter from integer cents (`RN-13`) and `dd/MM/yyyy` calendar-string formatter avoiding UTC-midnight local timezone shifts.
  - `components/overdue-customers-page.tsx`: renders `<h1>Painel do comercial</h1>`, section pill bar (`Semana`, active `Clientes em atraso`, `Evolução mensal`), 3 KPI cards (_Clientes em atraso_, _Valor vencido_, _Maior atraso_), customer search input (`Buscar cliente`), portfolio selector (`Todas as carteiras`), ranked customer table, and accessible inline row expansion (`aria-expanded`, `aria-controls`) revealing the 4-column overdue receivables sub-table (`Título`, `Vencimento`, `Atraso`, `Valor`), plus loading, empty, `401` session recheck, and retryable error states.
- Wired `/painel` in `src/app/routes/overdue-customers-route.tsx` and `src/app/routes/role-page.tsx`, and added a default empty MSW handler in `src/shared/testing/msw/handlers.ts` so existing shell/navigation tests remain isolated.
- Added Vitest unit/integration suites and Playwright + axe E2E tests (`1280x800` desktop and `390x800` mobile viewports, plus `SELLER` denial on `/painel`).
- **ADR evaluation:** Not applicable for creating a new ADR. The feature follows existing architectural boundaries and ADRs (`app -> features -> shared`, session identity and role guards in `src/app` per `ADR-0001`, and injected `ApiClient` + Zod boundary validation per `ADR-0003`) without introducing new dependencies, global state, or cross-cutting patterns.

## Resulting behavior

- Opening `/painel` as `MANAGER` or `FINANCE` loads `GET /api/v1/overdue-customers` and displays the ranked overdue customer table from highest `maxDaysLate` to lowest alongside the 3 KPI summary cards.
- Selecting a seller in `Carteira` triggers `GET /api/v1/overdue-customers?sellerId=<id>` and updates the table and KPI cards to that portfolio; choosing `Todas as carteiras` restores the full list.
- Typing in `Buscar cliente` filters visible rows client-side by customer name or ERP code (`C0071`) and updates the KPI summaries accordingly.
- Clicking a customer row (or activating its customer button via keyboard) toggles an inline sub-table (`Títulos vencidos de <Cliente>`) displaying `Título` (`901442 (2/3)`), `Vencimento` (`20/10/2026`), `Atraso` (`30 dias`), and `Valor` (`R$ 11.070,22`).
- The header greets "Olá, <first name>" with no gendered form and shows the ERP status as a pill ("ERP sincronizado em …" or "ERP fora do ar · dados de …"); `/painel` has no separate status strip, an exception now recorded in `add-internal-frame`.
- The dashboard sections are a list: "Clientes em atraso" is the current one, and "Semana" and "Evolução mensal" are marked unavailable with "Em breve".
- Empty responses or zero-match filters show `Nenhum cliente com títulos vencidos.`; API failures show `Não foi possível carregar os clientes em atraso.` with `Tentar novamente`; `401` triggers session revalidation; `SELLER` users remain blocked from `/painel`.

## Impact

- **Routes and navigation:** Replaces the provisional placeholder on `/painel` (`Painel do comercial`) for `MANAGER` and `FINANCE` while keeping `<h1>Painel do comercial</h1>` intact so existing role-menu and authentication tests remain compatible.
- **API:** Consumes `GET /api/v1/overdue-customers` from the companion backend branch `S2-08-overdue-customers`.
- **Security and environment:** Uses cookie-authenticated relative requests (`api/v1/overdue-customers`); no `VITE_*` variables, secrets, or browser-stored credentials added.
- **Dependencies and build:** No new packages added; Nginx/Docker static delivery unchanged.

## Validations executed

All commands ran on branch `S2-08-overdue-customers` on 2026-12-01:

| Command                                                                                                                        | Result                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Red** (`vitest run src/features/overdue-customers src/app/overdue-customers-access.test.tsx`)                                | Failed as expected (`Failed to resolve import "../components/overdue-customers-page"` and `Unable to find an accessible element with the role "table"` on `/painel`) |
| **Green** (`vitest run src/features/overdue-customers src/app/overdue-customers-access.test.tsx src/app/role-access.test.tsx`) | `Test Files 3 passed (3), Tests 53 passed (53)`                                                                                                                      |
| `tsc --noEmit` & `eslint .`                                                                                                    | exit `0`, 0 errors/warnings                                                                                                                                          |
| `pnpm test:coverage` (`vitest run --coverage`)                                                                                 | exit `0`; `Test Files 48 passed (48), Tests 327 passed (327)`; All files `98.07%` statements, `94.81%` branches, `98.08%` functions, `98.02%` lines                  |
| `playwright test e2e/overdue-customers.spec.ts`                                                                                | exit `0`; `3 passed (33.5s)` (desktop `1280x800` + mobile `390x800` with zero WCAG 2.1 A/AA axe violations and zero horizontal overflow, plus `SELLER` denial)       |
| `openspec validate --all --strict --no-interactive`                                                                            | exit `0`; `Totals: 6 passed, 0 failed (6 items)`                                                                                                                     |
| `node scripts/check-agent-skills.mjs` (`pnpm skills:check`)                                                                    | exit `0` (`7 skills citi-*`, `6 skills openspec-*`)                                                                                                                  |
| `vite build` (`pnpm build`)                                                                                                    | exit `0`; `257 modules transformed`, `dist/assets/index-pT03QkNq.js` `483.14 kB`                                                                                     |
| `prettier --check` on touched/created files                                                                                    | `All matched files use Prettier code style!`                                                                                                                         |

- **Pull request review fixes (2026-12-03):**
  - SDD: the dashboard header requirement (neutral greeting, ERP status in the header, unavailable sections) was added, and the `/painel` exception was recorded in the `add-internal-frame` working-features requirement.
  - Red: `vitest run src/features/overdue-customers src/app/overdue-customers-access.test.tsx` → `Tests 4 failed | 14 passed (18)`. The three greeting cases found "Bem-vinda"/"Bem-vindo" instead of "Olá, <first name>", and the sections were not a list with the current and unavailable entries marked. The two new ERP status tests passed already: the pill existed and lacked only a test and a recorded exception.
  - Green: the same command → `Tests 18 passed (18)`. Refactor review: skipped, the change is one string and the section markup.
  - `tsc --noEmit` and `eslint .` → exit `0`; `pnpm test` → `480 passed` of 482, the two failures being an empty, untracked `.agents/skills/citi-doc-cliente/` folder on the reviewing workstation and `sign-in-illustration.test.tsx › shows the static image when 'only WebGL1 can be created'`, which passed 3 of 3 times alone with and without these changes; `openspec validate --all --strict --no-interactive` → `Totals: 8 passed, 0 failed (8 items)`; `playwright test e2e/overdue-customers.spec.ts e2e/internal-frame.spec.ts e2e/erp-sync-status.spec.ts` → `24 passed`, including axe at 390 px.

## Related artifacts

- Proposal: `openspec/changes/s2-08-overdue-customers/proposal.md`
- Specification: `openspec/changes/s2-08-overdue-customers/specs/overdue-customers/spec.md`
- Design: `openspec/changes/s2-08-overdue-customers/design.md`
- Tasks: `openspec/changes/s2-08-overdue-customers/tasks.md`
- Related ADRs: `docs/adr/0001-web-session-identity-and-route-protection.md`, `docs/adr/0003-erp-sync-feature-placement-and-api-client-provision.md` (no new ADR warranted)

## Usage

Sign in as a `MANAGER` or `FINANCE` user and open `/painel` (_Painel do comercial_). Filter by seller portfolio with the `Carteira` selector, search by customer name or ERP code in `Buscar cliente`, and click any customer row to expand or collapse its overdue receivables.

## Implementation notes

- `Semana` and `Evolução mensal` stay visible as in the approved prototype but are marked unavailable until their own Sprint 2 tasks (`F13` and `F15`).
- The OpenSpec change remains `in-progress` until explicit archive confirmation.
