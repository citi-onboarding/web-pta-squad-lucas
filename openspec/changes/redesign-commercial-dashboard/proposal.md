## Why

The commercial dashboard (`/painel`) was delivered in two halves by the other squad (`s2-07-revenue-dashboard` and `s2-08-overdue-customers`), with a prototype layout, a comparison chart, a red overdue card and its own ERP status. In the web redesign approved by João in the preview (2026-12-06, revised panel) it became one page with tabs: a notices banner, a weekly revenue card with one protagonist figure, a customers at risk card that says it is unavailable, a panel of pending items that lead to where the work is, sellers and states side by side, and a sortable overdue table. This change specifies that page.

## What Changes

- **Header:** greeting "Olá, <first name>", a sentence that follows the selected tab, a notices banner above the tabs (shown only when something is pending; today only contracts to notify, with "Ver contratos"), tabs "Semana", "Clientes em atraso" and "Evolução mensal · Em breve"; the ERP status lives in the frame header (**BREAKING** for tests that look for the dashboard's own status or the old subtitle).
- **Semana (BREAKING for copy and layout):** week selector; "Faturamento semanal" with the current week as the main figure, the variation in percent with an arrow, then the previous week and the absolute difference in the semantic colour, without bars, legend or calendar icons; "Clientes em risco" in an explicit unavailable state; "Pendências operacionais" with "Clientes em atraso" (opens the overdue tab), "Contratos para avisar" (opens `/contratos`) and "Pedidos no financeiro" (unavailable); sellers with a column header and bars on the leader's scale (leader amber, others navy) beside the states table. The comparison chart and the red overdue card are removed. The current week shows its figures so far against the whole previous week, without a notice (João, 2026-12-06).
- **Clientes em atraso:** three indicators computed from the visible rows, a "Clientes com títulos vencidos" section with search, portfolio and a new "Ordenar por" control (Maior atraso, Menor atraso, Maior valor, Menor valor), only in the web.
- **Interaction:** only figures with a shortcut react to the pointer; plain indicators have no hover (João, 2026-12-06).

### In scope

The `/painel` page of `MANAGER` and `FINANCE`, both tabs, the banner, the pending items panel, client-side ordering of the overdue table, texts and states.

### Out of scope

- **Customers at risk figures:** the churn risk classification (F27/S2-05) exists only as the `churn_risks` table in the backend database, with no endpoint; the card stays unavailable until the backend exposes it. Backend dependency.
- **Orders waiting for finance:** no endpoint offers that count to the manager; the figure stays unavailable. Backend dependency.
- Other notices in the banner (overdue customers, finance), and a filtered link to the contracts page.
- "Evolução mensal" (PRD US-015): stays "Em breve".
- Comparing the partial current week with the same number of days of the previous week: a backend proposal, not approved.
- The frame, the tabs component, the ERP status and the global hover token (`redesign-app-shell`, `redesign-erp-sync-status`).
- Backend and API contract changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dashboard`: removes "Prototype-aligned weekly summary layout" and "Overdue summary below seller revenue"; modifies "Weekly revenue total and previous-week comparison", "Weekly revenue breakdowns by seller and by state" and "Week selection and automatic post-synchronization refresh"; adds the weekly tab layout, the notices banner, the customers at risk card and the pending items panel.
- `overdue-customers`: modifies "Ranked overdue customers list and summary indicators" and "Dashboard header"; adds the ordering of the table and the non-interactive indicators.

Neither capability has a consolidated spec yet; see design D7.

## Impact

- **Business:** managers and finance read the week at a glance and go straight from a pending figure to the page where it is handled; missing figures are shown as unavailable instead of invented.
- **Security:** no change; roles, the `401` session check and the refusal of `SELLER` and `ADMIN` stay as specified. The dashboard reads the contracts list with the user's session; the server still decides who may read it.
- **API contract:** unchanged. The dashboard now also consumes the contracts endpoint (already used by `/contratos`, same query and cache) besides the weekly revenue and overdue customers endpoints; ordering is done in the browser.
- **Code:** `src/app/routes/dashboard-page.tsx`, `src/features/contracts` (`contract-notices`, `use-contract-notices`, composed by the page), `src/features/dashboard` (weekly view, `alerts-banner`, `weekly-comparison`, `churn-risk-card`, `pending-panel`, sellers, states, formatting), `src/features/overdue-customers` (page; `overdue-summary-card` removed), `src/shared/components` (`MetricGroup`, `SectionHeader`, `SearchField`, `LineIcon`, toolbar controls), tests and e2e of the dashboard.
