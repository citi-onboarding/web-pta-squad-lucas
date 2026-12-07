## Context

`/painel` is composed in `src/app/routes/dashboard-page.tsx` from two features, `dashboard` (weekly revenue) and `overdue-customers`; `overdue-customers-route.tsx` was removed by the other squad when the tabs were integrated. The page composes the overdue pending item from `overdue-customers/queries/use-overdue-summary` and passes it to the weekly view, so that `dashboard` does not import `overdue-customers`. The revised panel (banner, weekly card, risk card, pending items) is implemented in the working tree and approved in the preview (João, 2026-12-06); it is the source of truth for this change.

## Goals / Non-Goals

**Goals:** the page in the delta specs over the existing endpoints and queries.

**Non-Goals:** "Evolução mensal", any change to how the weekly comparison is computed, churn risk or finance figures (no endpoint), the frame and the tabs component (`redesign-app-shell`).

## Decisions

### D1. Contracts composed by the application

The banner and "Contratos para avisar" need the contracts list, which belongs to `src/features/contracts`. A feature must not import another feature, so the contracts feature owns the summary: `src/features/contracts/queries/use-contract-notices.ts` reads `contractsQueryOptions` with the injected client (same key and cache as `/contratos`), `src/features/contracts/lib/contract-notices.ts` summarizes it with `summarizeContractNotices` (counts of `NOTIFY_BY` and `NOTICE_OVERDUE` and the nearest `NOTIFY_BY` deadline, no rule recomputed) and words it with `describeContractNotices`, and `src/app/routes/dashboard-page.tsx` only composes: it passes the resulting item to the weekly view and the banner. Rejected: importing contracts from `dashboard` (boundary rule); a new summary endpoint (backend change).

### D2. Banner only for real notices

`AlertsBanner` renders nothing when the total is zero, and the page renders it only after the contracts answered; a failure hides it, while the pending panel shows the failure in its own cell. It is a white strip with a thin border, without an amber background, so it does not compete with the weekly figures. "Ver contratos" opens `/contratos` without a filter, because the contracts page keeps its filter in page state, not in the address.

### D3. Weekly card with one protagonist (proposal A)

`WeeklyComparison` shows the current week as the main figure, the API percentage with an arrow and a semantic colour, and below a divider the previous week and the signed difference. The percentage is never computed: a `null` from the API becomes "Semana anterior sem faturamento" or "Sem faturamento nas duas semanas". Rejected: the previous indicator row and the comparison bars (João chose proposal A).

### D4. Unavailable states instead of invented figures

"Clientes em risco" has no endpoint: the classification (F27/S2-05) lives only in the backend table `churn_risks`. "Pedidos no financeiro" has no endpoint for the manager. Both show "—" and an unavailable text, with no action, and are recorded as backend dependencies outside this change.

### D5. Pending panel: whole cell as the shortcut

`PendingPanel` places the shortcut link or button inside the cell and stretches its hit area over the cell, so the figure itself is the shortcut while keyboard and screen readers keep one named control ("Ver clientes em atraso", "Ver contratos"). Only cells with a shortcut get the hover colour; plain indicators (`MetricGroup`) have none (João, 2026-12-06).

### D6. Ordering, dates and states as before

The overdue ordering is done in the browser ("Menor atraso" reverses the server order, amounts use a stable sort) and the indicators keep the server order. `weekRangeLong` and `weekRangeShort` format calendar days in UTC; state names come from a closed map. Seller bars start at zero on the leader's scale; the leader's bar is amber.

### D7. Delta against unarchived bases

`openspec/specs/dashboard` and `openspec/specs/overdue-customers` do not exist; their requirements are ADDED by `s2-07-revenue-dashboard` and `s2-08-overdue-customers`, both active. The MODIFIED blocks copy the full requirements with identical headers and keep every base scenario name; the REMOVED blocks name requirements of `s2-07`. `openspec validate --strict` does not check either against a base, so the archive order is a hard dependency: `s2-07-revenue-dashboard`, `s2-08-overdue-customers`, then this change, re-checked in a scratch copy of `openspec/` in Consolidation. The two bases disagree about the current tab; the modified "Dashboard header" settles it on "Semana", as the code does.

### D8. No ADR

Local to the page and reversible. The application-layer composition of D1 follows the existing boundary rule.

## Risks / Trade-offs

- [`FINANCE` opens `/painel` but the contracts endpoint and page require `MANAGER`] → backend `d394102` returns `403` to finance. The banner stays hidden and "Contratos para avisar" shows "Indisponível no momento" with no shortcut, as agreed with João.
- [Global hover token] → the preview changed `--color-surface-hover` to a very light yellow (`#fffaee` in light) across the whole app, not only here. This change only relies on it; the frame and theme spec of `redesign-app-shell` must cover the token change. Pending for the coordination; no other change is edited here.
- [The partial current week is compared with a whole previous week] → accepted by João; changing it needs a backend proposal.
- [`weekly-revenue.test.tsx` retry cases fail to find "Tentar novamente" in the cycle 0 run] → investigated in Red before being classified as a copy change or a regression.

## Migration Plan

No migration. Rollback is reverting the merge.
