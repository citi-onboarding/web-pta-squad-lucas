---
change_id: s3-01-churn-risk-list
date: 2026-12-07
status: in-progress
owners: [Gabriel Stamford]
tags: [churn-risk, customers, dashboard, contacts, prototype]
related_adrs: [ADR-0001, ADR-0007]
openspec_change: openspec/changes/s3-01-churn-risk-list/
---

# Churn risk list page, outreach contact actions, and customer card risk

## Objective

Deliver the **`Clientes em risco`** screen (`/clientes-em-risco`) for `MANAGER`, `FINANCE`, and `SELLER` users (`F27`, `US-027`, `US-028`) aligned with the DistriLux prototype and the new unified portal design system, connect the live churn-risk donut card on `/painel`, and display the customer's calculated churn-risk band, reason, and date on the customer card (`/clientes/:id`, `US-004`, `RN-20`).

## Change made

- Added `src/features/churn-risk/` (`types/churn-risk.ts`, `api/churn-risk-endpoints.ts`, `queries/churn-risk-queries.ts`, `components/churn-risk-page.tsx`, `__tests__/fixtures.ts`) and `src/shared/lib/format-recife-day.ts`.
- Mounted `/clientes-em-risco` via `src/app/routes/churn-risk-route.tsx`, `src/app/routes/role-page.tsx`, and `src/app/role-access.ts` (for `MANAGER`, `FINANCE`, and `SELLER`), keeping `/painel` aligned at three tabs while populating the live `ChurnRiskCard` donut on `/painel` (`src/features/dashboard/components/churn-risk-card.tsx`).
- Updated `src/features/customers/` (`types/customer.ts`, `components/risk-block.tsx`, `components/customer-card-view.tsx`) to validate and render `risk` (`Alto`, `Médio`, `Baixo`, `mainReason`, and calculation date) on `/clientes/:id`.
- Added automated Vitest coverage (`src/app/churn-risk.test.tsx`, `src/app/customer-card.test.tsx`, `src/app/weekly-revenue.test.tsx`) and Playwright + axe E2E scenarios (`e2e/churn-risk.spec.ts`, `e2e/dashboard.spec.ts`).

## Resulting behavior

- `/clientes-em-risco` displays the weekly recalculation date, three summary KPI cards (`Risco alto`, `Risco médio`, `Já contatados`), customer search, seller portfolio filter (hidden for `SELLER`, whose view is strictly scoped to own portfolio per `RN-08`), segment filter, and ranked table ordered from highest probability to lowest.
- Clicking `"Vendedor já ligou"` calls `POST /api/v1/churn-risk/:customerCode/contacted`, increments `"Já contatados"`, and replaces the button with `"✓ Contato registrado"`, formatted date, user name, and `"Desfazer"`. Clicking `"Desfazer"` calls `DELETE /api/v1/churn-risk/:customerCode/contacted` and decrements `"Já contatados"`.
- Clicking or keyboard-activating a customer row navigates to `/clientes/:id`, where `"Risco de perda"` displays the calculated band, main reason, and calculation date (`RN-20`), or `"Ainda não disponível."` when uncalculated.
- `ADMIN` users are denied access (`"Você não tem acesso a esta página"`).

## Impact

- Consumes `GET /api/v1/churn-risk`, `POST /api/v1/churn-risk/:customerCode/contacted`, `DELETE /api/v1/churn-risk/:customerCode/contacted`, and the enriched `risk` field of `GET /api/v1/customers/:id` using relative paths and Zod boundary validation.
- Depends on the companion backend `S3-01-churn-risk-list` PR; rollback is safe by reverting this PR.
- Preserves strict `app → features → shared` dependency boundaries and WCAG 2.1 AA accessibility across desktop and `390 px` viewports.

## Validations executed

- `tsc --noEmit` and `vite build` — exited `0`.
- `eslint .` — `0` errors.
- `vitest run src/app/churn-risk.test.tsx src/app/customer-card.test.tsx src/app/weekly-revenue.test.tsx src/app/role-access.test.tsx src/app/internal-frame.test.tsx` — `5 passed (5)`, `151 passed (151)`.
- `openspec validate --all --strict --no-interactive` — `22 passed, 0 failed`.
- `node scripts/check-agent-skills.mjs` — exited `0`.
- Playwright + axe E2E (`e2e/churn-risk.spec.ts`): 2 Chromium scenarios passed at desktop and `390 px` during Green verification.

## Related artifacts

- Proposal: [proposal.md](../../openspec/changes/s3-01-churn-risk-list/proposal.md)
- Specification: [spec.md](../../openspec/changes/s3-01-churn-risk-list/specs/churn-risk/spec.md)
- Design: [design.md](../../openspec/changes/s3-01-churn-risk-list/design.md)
- Tasks: [tasks.md](../../openspec/changes/s3-01-churn-risk-list/tasks.md)
- Related ADRs: `ADR-0001`, `ADR-0007` (no new ADR required)

## Usage

Sign in as `MANAGER` (`fernanda@distrilux.com.br`), `FINANCE` (`sergio@distrilux.com.br`), or `SELLER` (`patricia@distrilux.com.br`), open **`Clientes em risco`** (`/clientes-em-risco`) in the sidebar (or click **`Ver clientes`** on the `/painel` risk card), filter by portfolio/segment/search, click **`Vendedor já ligou`** / **`Desfazer`**, and open any customer row to view their risk block on `/clientes/:id`.

## Implementation notes

- Reconciled with the unified portal visual redesign merged from `origin/develop` (`redesign-app-shell`, `redesign-commercial-dashboard`, `redesign-customer-search`).
