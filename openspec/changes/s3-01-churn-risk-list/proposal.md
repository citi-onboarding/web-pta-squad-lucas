## Why

Commercial leadership (`Fernanda`), finance (`Sérgio`), and sellers need to view high- and medium-risk customers in the portal (`F27`, `US-027`, `US-028`), understand why each account is at risk and when it was last recalculated (`RN-20`), filter by seller portfolio and segment, record or undo outreach calls (`"Vendedor já ligou"` / `"Desfazer"`), and inspect churn risk directly on the customer card (`US-004`).

## What Changes

- Add `src/features/churn-risk/` delivering the **`Clientes em risco`** experience aligned visually with the approved DistriLux prototype:
  - Header showing `"Clientes em risco"` and the weekly recalculation date (`"Recalculado toda semana (último: dd/MM/yyyy)."`).
  - Three summary KPI cards: **`Risco alto`** (count + 12-month BRL revenue), **`Risco médio`** (count + 12-month BRL revenue), and **`Já contatados`** (live contacted count out of total listed customers this week).
  - Search box (`Buscar cliente`) plus **`Todas as carteiras`** (for `MANAGER` and `FINANCE`) and **`Todos os segmentos`** filters.
  - Ranked table (`Cliente` linking to `/clientes/:id`, `Vendedor`, `Risco`, `Motivo principal`, `Última compra`, `Faturamento em 12 meses`, and `Contato`) ordered from highest probability to lowest.
  - Interactive contact registration: clicking **`"Vendedor já ligou"`** updates **`"Já contatados"`** and replaces the button with **`"✓ Contato registrado"`**, formatted date, user name, and a **`"Desfazer"`** action that reverts the registration and decrements the counter.
- Mount the churn-risk view at **`/clientes-em-risco`** through the sidebar for `MANAGER`, `FINANCE`, and `SELLER`, with sellers seeing high and medium risk in their own portfolio.
- Populate `RiskBlock` on the customer card (`/clientes/:id`, `src/features/customers/`) with the customer's risk band (`Alto`, `Médio`, `Baixo`), `mainReason`, and calculation date (`US-004`, `RN-20`).

### In Scope

- `src/features/churn-risk/` feature module (Zod boundary validation, API functions, TanStack Query queries/mutations, prototype KPI cards, filters, table, and contact/undo controls).
- Routing `/clientes-em-risco` in `src/app/routes/role-page.tsx` and exposing it in the sidebar, immediately below `"Painel do comercial"` where that item is available.
- Updating `src/features/customers/` (`types/customer.ts`, `components/risk-block.tsx`, `components/customer-card-view.tsx`) to display calculated churn risk on `/clientes/:id`.
- Vitest + Testing Library + MSW unit/integration tests and Playwright + axe end-to-end accessibility tests.

### Out of Scope (Non-Goals)

- Mobile manager app risk views (`S3-03` / `S3-06`).
- Modifying backend scoring rules (covered by `s3-01-churn-risk-list` in `backend-pta-squad-lucas`).

## Capabilities

### New Capabilities

- `churn-risk`: Sidebar page at `/clientes-em-risco` with summary KPI cards, seller/segment/search filters, contact registration and undo, seller portfolio scoping, and customer-card risk section (`US-004`, `US-027`, `US-028`, `RN-08`, `RN-20`).

### Modified Capabilities

- `dashboard`: the seller and state revenue rows of `/painel`, which open nothing, lose their hover highlight, so that only rows with an action look interactive.

## Impact

- **Business:** Gives `Fernanda`, `Sérgio`, and sellers immediate visibility into high- and medium-risk accounts, revenue at stake, outreach progress, and per-customer risk explanations.
- **API Contract:** Consumes `GET /api/v1/churn-risk` (`?sellerId=&segment=`), `POST /api/v1/churn-risk/:customerCode/contacted`, `DELETE /api/v1/churn-risk/:customerCode/contacted`, and the enriched `risk` field of `GET /api/v1/customers/:id` via relative paths with Zod validation at each feature boundary.
- **Security:** Enforces existing role guards (`ADMIN` blocked from `/clientes-em-risco` and `/painel`; `SELLER` sees only own portfolio and cannot open `/painel`); triggers session re-evaluation on `401`.
- **Dependencies:** None — uses existing React 19, React Router, TanStack Query, Zod 4, Tailwind CSS 4, Vitest, MSW, and Playwright stack.

## Customer card navigation

The risk list reuses the standard customer card at `/clientes/:id`. It adopts the overdue list's section header, toolbar and typography, with simple colored dots for risk classifications.
