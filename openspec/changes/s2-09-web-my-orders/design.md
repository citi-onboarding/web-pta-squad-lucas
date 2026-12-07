## Context

See `proposal.md` for motivation and scope, and `specs/orders/spec.md` for the behavior.

Current state that shapes the approach:

- **Routes and roles.** `src/app/role-access.ts` lists `/pedidos` for `SELLER` ("Meus pedidos"), `MANAGER` ("Pedidos") and `FINANCE` ("Pedidos"). `src/app/router.tsx` maps every listed path to `RolePage`, which shows a feature page from `featurePages` or the "Em construção" placeholder, and "Você não tem acesso a esta página" to a role that does not list the path. `/pedidos/novo` and `/pedidos/:id/editar` are separate routes to `OrderBuilderRoute`, each wrapped in `RequireIdentity`.
- **Orders feature.** `src/features/orders` holds the builder: Zod schemas with `timestampSchema` (`parseAbsolute`), endpoints that receive an injected `ApiClient`, query options keyed by the actor (`["orders", ..., actor.id, actor.role, ...]`), `formatCents`, `shortId`, `isSessionRefusal` and `useReportSessionRefusal`. `components/status-chip.tsx` derives one of three labels ("Enviando", "Enviado ao ERP", "Erro de envio") from a submission and a pending flag; it is not a status-to-label map.
- **Failure display.** Pages show an alert with a title, `getFailureReason(error)` and "Tentar novamente". `getFailureReason`'s `400` text is about sign-in. The request-failure component and the kept-failure rule the task refers to (`RequestFailure`, `useKeptFailure`) came with S2-02 in `src/features/customers` (web PR #22, merged into `develop`); D7 moves them to `src/shared`.
- **Query client.** `retry: 1`, `staleTime: 60_000`, no refetch on focus.
- **Dates.** No code formats in `America/Sao_Paulo`. The builder and ERP sync format in the browser's zone; the dashboard uses `America/Recife`.
- **Styles.** Tokens in `src/shared/styles/globals.css`: `--background #f4f6fa`, `--foreground #0b1633`; the font stack is Arial. Hanken Grotesk is not in the repository on any branch. The builder screens use the plain classes of `components/styles.ts`; the navy header card and amber primary button exist only in the approved prototype.
- **Backend contract** (backend change `s2-09-my-orders`, backend PR #30): `GET /api/v1/orders/mine?customerId&status&cursor` returns `{ orders: [{ id, status, createdAt, customer: { id, erpId, name }, totalCents, erpOrderNumber }], nextCursor }`, 20 per page, newest first; unknown parameters and malformed values answer `400`. `GET /api/v1/orders/mine/{id}` adds `updatedAt`, `reviewedTotalCents`, `erpTotalCents`, `items` (the draft item shape: `id, productId, quantity, unitPriceCents, subtotalCents, product: { erpId, description, unit, active }`) and `history` (`occurredAt` with offset, `previousStatus`, `nextStatus`, `reason`, `actor: { id, name }`), oldest first. Both answer `401` without a session, `403` to `FINANCE` and `ADMIN`; the detail answers the same `404` for a missing order and another user's order. `totalCents` is already the ERP total once accepted. The backend limits a seller to the orders they created for customers of their current portfolio (backend ADR-0015, from the review of PR #30): after a portfolio move, the former seller no longer lists those orders and their detail answers `404`, which this change already shows as the unavailable screen.

## Goals / Non-Goals

**Goals:**

- Two screens inside the `orders` feature, reusing its schemas, formatters and session handling, with no import from another feature.
- One query per screen, keyed by everything that changes its response, and no copy of server data in client state.
- The filters in the address; the cursor in memory.
- The same failure, retry and session rules as the existing screens.

**Non-Goals:**

- Changing the order builder, its labels or its routes.
- A shared design system, a new font or new color tokens.
- Promoting any formatter to `src/shared` in this change.

## Decisions

### D1: Placement

- **Choice:** new files in `src/features/orders`: `types/tracked-order.ts` (Zod schemas of both responses), `api/tracked-order-endpoints.ts`, `queries/tracked-order-queries.ts`, `lib/order-status-labels.ts`, `lib/history-reasons.ts`, `lib/format-date-time.ts`, `lib/customer-options.ts`, and components for the list, the detail, the filters and the failure block. `src/app/routes` gets the two route components that inject the `ApiClient`, the actor and the session check, as `order-builder-route.tsx` does.
- **Rationale:** the screens read orders, reuse `formatCents`, `shortId`, the session refusal rule and the item shape, and a feature must not import another feature. The capability is therefore `orders`.
- **Alternatives rejected:** a new `order-tracking` feature (would duplicate the order schemas and formatters or need them promoted to `src/shared` first); adding the tracked shapes to `types/order.ts` (mixes builder and tracking contracts in one file).

### D2: Routes and role access

- **Choice:** `/pedidos` stays in `role-access.ts` and `RolePage` shows the tracking list for `SELLER` and `MANAGER`, and the existing placeholder for `FINANCE` (its menu entry stays). A new route `/pedidos/:id`, wrapped in `RequireIdentity`, shows the detail to `SELLER` and `MANAGER` and "Você não tem acesso a esta página" to other roles, without a request. React Router ranks the static `/pedidos/novo` above `/pedidos/:id`, and `/pedidos/:id/editar` has one more segment, so the builder routes keep matching; a router test pins it. Menu labels do not change.
- **Rationale:** the backend refuses `FINANCE` and `ADMIN` (`403`), so the web must not request for them. The finance queue is a separate feature.
- **Alternatives rejected:** removing `/pedidos` from the finance menu (a menu decision outside this task); showing finance the list and its `403` (a broken screen behind a menu entry).

### D3: Data layer

- **Choice:** schemas mirror the documented contract: UUIDs with `z.uuid()`, the eight statuses with `z.enum`, integers for cents and ERP numbers, nullable fields as documented, timestamps through the existing `timestampSchema`. Unknown properties are ignored, as in the existing schemas. Endpoints build the path with `encodeURIComponent` and send only defined filters. The list uses an infinite query with `initialPageParam: null` and `getNextPageParam: (page) => page.nextCursor`. Keys: `["orders", "mine", actor.id, actor.role, "list", customerId ?? null, status ?? null]` and `["orders", "mine", actor.id, actor.role, "detail", orderId]`, so the lists of a user can be read together without the details. The cursor is passed back unchanged and never parsed.
- **Rationale:** validation at the feature boundary (AGENTS.md); a key per user and filter so that two users or two filters never share data.
- **Alternatives rejected:** strict objects (a new backend field would break the screen for no reason); a manual page array in state (duplicates the query and loses the cache).

### D4: Filters in the address

- **Choice:** `customerId` and `status` are read from the search parameters and validated with the same Zod enum and `z.uuid()`; an invalid value is treated as absent. A change writes the search parameters with `replace: true`. The list query key holds the filters, so a change starts at the first page. `Limpar filtros` removes both.
- **Rationale:** reload and the back button keep the filters; replacing the entry keeps one history step for the list, so Back from a detail returns to the filtered list and Back from the list leaves the page.
- **Alternatives rejected:** pushing a history entry per change (Back would step through filters); the cursor in the address (a stale cursor on reload, and the backend returns pages from it without the earlier ones).

### D5: Customer filter options (decided option B, temporary)

- **Choice:** options are derived, not stored: the union of the customers of every cached list query of the same actor, whatever its filters, read from the query cache on every render, without a cache subscription, deduplicated by ID and sorted with `localeCompare(…, "pt-BR")`. The selected customer is always present, as "Cliente selecionado" when no cached order names it. The note "O menu mostra os clientes dos pedidos já carregados." is shown under the select.
- **Rationale:** the options keep every customer seen while the user filters, without a second copy of server data (AGENTS.md forbids duplicating query results in client state).
- **Retention:** the list queries are never garbage collected while the page is open (`gcTime: Infinity`), so an option does not disappear after five unused minutes. Sign-out already removes every query, and the keys hold the user and role. **Point for the pull request** (accepted on 2026-12-05): memory grows with the filter combinations visited until a reload or sign-out.
- **Known limit (goes in the pull request):** the options are not kept across a page reload. After a reload with a customer filter, the menu shows "Cliente selecionado" until a loaded list names that customer, and offers only the customers loaded since. Accepted: the menu is replaced by the customer search after S2-02 is merged.
- **Alternatives rejected:** a `useState` accumulator (duplicates server data); options from the current query only (shrinks to the selected customer, against the decision); a request to the customers API (S2-02 was not merged when this was decided; replacing the menu with the customer search is a follow-up).

### D6: Pages and their states

- **Choice:** "Carregar mais" calls `fetchNextPage` only when no page is loading, and is `disabled` while one is (the spec asks for a disabled button). A failed next page keeps the loaded pages (`isFetchNextPageError`), shows its own alert, and "Tentar novamente" calls `fetchNextPage` again with the same cursor. The count lives in a `role="status"` region.
- **Note for tests:** screen tests use the application query client, and a transient failure is repeated once (D12), so a handler that must reach the failure state fails twice.

### D12: Automatic retries and offline browser

- **Choice:** the list and detail queries use the rule of the other order queries (`order-queries.ts`): `retry: (failures, error) => failures < 1 && isTransient(error)` and `networkMode: "always"`. `isTransient` counts a failure that is not an `ApiError` (connection, timeout or contract), and the statuses `408`, `429` and `500` and above. The rule is shared, not copied.
- **Rationale:** the default client settings repeat every failure, a `404` included, and pause a query of an offline browser, which would leave "Carregando pedidos…" on screen.
- **Alternatives rejected:** the client default (`retry: 1`, `networkMode: "online"`); no automatic retry (differs from the other order screens).

### D13: Reading a shown order again

- **Choice:** only `401`, `403` and `404` remove a loaded order. Any other failure of a re-read, a server error or no connection included, keeps it on screen without a notice. The `404` and the refusals are decided on the kept failure of D7, so that the unavailable screen outlasts a re-read, which clears the error of a query without data.
- **Rationale:** a refusal means the order may no longer be seen; a passing failure does not, and replacing a readable order with an error would lose information.
- **Alternatives rejected:** a notice about the stale order (not specified; no text was decided); replacing the order with the load failure on any error.

### D7: Failure block and retry rule

- **Choice:** the orders feature gets its own failure block and kept-failure rule with the same behavior as S2-02's `RequestFailure` and `useKeptFailure`: title, reason chosen from the failure kind, "Tentar novamente" kept on screen and focusable with `aria-disabled` while the retry is in flight, activation ignored meanwhile, so no second request is sent; `400` shows the title without a reason text (the shared one is about signing in) and without retry, on the list and on the detail; `401` and `403` are reported to the session check through `useReportSessionRefusal`.
- **Placement (review of PR #24):** S2-02 is now in `develop`, so the copy is removed. One `RequestFailure` (`src/shared/components/request-failure.tsx`) and one `useKeptFailure` (`src/shared/lib/use-kept-failure.ts`) serve customers and orders. The component reads the status from the error, as both copies did; what differed is passed by each feature: the text shown for a `400` (customers: "Altere o texto e tente novamente."; orders: none) and the classes of the block and of the retry button, so neither screen changes.
- **Rationale:** features cannot import each other, and two copies of one rule drift apart.
- **No ADR:** a local, reversible move of existing code to `src/shared`, with no new dependency or boundary.
- **Alternatives rejected:** keeping the copy (two rules to keep in step); one look and one `400` text for both screens (a visible change outside a refactor); the plain `disabled` retry of the dashboard (drops the focus).

### D8: Dates and amounts

- **Choice:** `lib/format-date-time.ts` formats `DD/MM/AAAA HH:mm` with `timeZone: "America/Sao_Paulo"` and `hourCycle: "h23"`. Amounts use the feature's `formatCents`; quantities use `Intl.NumberFormat("pt-BR")` followed by the unit.
- **Rationale:** a fixed zone makes the screen and its tests independent of the browser's zone. `America/Sao_Paulo` and `America/Recife` give the same time today (UTC−3, no daylight saving since 2019).

### D9: Visual language

- **Choice:** the approved prototype's look with existing tokens only: header card with `bg-foreground` (`#0b1633`) and white text, white cards with the `#d6dce7` border already used by the placeholder, the amber classes already used for the primary action, the existing font stack. Status chips: text plus a tone from the existing Tailwind palette. Rows are a single-column stack below `sm` and a grid above it; the items table is inside an `overflow-x-auto` region with `tabIndex={0}`, `role="region"` and `aria-label="Itens do pedido"`.
- **Rationale:** the task asks not to introduce colors without need; Hanken Grotesk is not in the repository and adding a font is an application-wide change.

### D10: Status labels and history reasons

- **Choice:** `lib/order-status-labels.ts` maps the eight statuses to the decided pt-BR labels, with `SEND_ERROR` reading "Erro de envio" as in the order builder (K2), and is used by the list, filter, detail and history. `lib/history-reasons.ts` maps the reason codes the backend writes today to pt-BR text and returns nothing for an unknown code. The builder's `StatusChip` is not changed.
- **Rationale:** there is no status-to-label helper to reuse; the builder's chip answers a different question (submission state with a pending flag).
- **Alternative rejected:** reusing the builder chip (three labels only, and it needs a submission object).

### D11: No ADR

Local and reversible: two screens in one feature, no dependency, no change to a boundary. The temporary customer menu and the failure copy are recorded here with their follow-ups.

## Decisions given by the user (2026-12-05)

DEC1 to DEC8 were given with the task and confirmed after the specification review.

- **DEC1.** Status labels: Rascunho, Enviando, Enviado ao ERP, Erro de envio, Crédito bloqueado, Aguardando financeiro, Aprovado, Recusado; always as text.
- **DEC2.** Cursor pagination with "Carregar mais", 20 per page, pages appended, the cursor opaque.
- **DEC3.** Customer filter, option B (D5), temporary until the S2-02 customer search; no S2-02 code. The options are derived from the query cache and are not kept across a reload.
- **DEC4.** Status filter with one status or "Todos os status".
- **DEC5.** Filters in the address; the cursor not.
- **DEC6.** The displayed total is the backend's `totalCents`; "Total salvo no portal" only in the detail and only when it differs.
- **DEC7.** Fluid pages that work at phone width, real links and buttons, labelled selects, `status` and `alert` roles.
- **DEC8.** The visual language of the approved order screens with existing tokens and components.

## Assumptions

W1 to W6 were accepted as written on 2026-12-05.

- **W1.** `FINANCE` keeps the placeholder at `/pedidos`; menu labels do not change (D2).
- **W2.** Texts not given by the task: "Nº no ERP <number>" in the list, "Nenhum pedido encontrado com esses filtros.", "Não foi possível carregar os pedidos.", "Não foi possível carregar mais pedidos.", "Não foi possível carregar o pedido.", "Cliente selecionado", "Todos os clientes", the totals sentence, and the history reason texts of the spec.
- **W3.** A `400` on the list shows the failure without retry and with "Limpar filtros"; the filters are validated before sending, so it is not expected.
- **W4.** A non-UUID `:id` shows the unavailable screen without a request.
- **W5.** The detail does not show `updatedAt`, `previousStatus` or whether a product is still active; it offers no link to the builder, also for drafts (backend K2: the draft read can answer `404` for an order listed here).
- **W6.** The quantity is shown with its unit (`12 UN`).

## Conflicts between the task text and the code

Resolved on 2026-12-05.

- **K1.** The task says the role-access entry "Meus pedidos" points to `/pedidos`. It does for `SELLER`; `MANAGER` and `FINANCE` list `/pedidos` as "Pedidos", and `FINANCE` is refused by the backend (W1). **Resolution:** the menu names stay as they are.
- **K2.** The task and the prototype say "Erro no envio" for `SEND_ERROR`; the builder shows "Erro de envio" for the same state. **Resolution:** the new screens use "Erro de envio", one word different from the prototype.
- **K3.** The task asks to reuse the existing request-failure component; when this was written it existed only on the S2-02 branch (D7). **Resolution:** first a copy inside `orders`; after S2-02 was merged, the review of PR #24 moved one copy to `src/shared` (D7).
- **K4.** "America/Sao_Paulo like the rest of the app": no screen uses that zone today (D8). **Resolution:** `America/Sao_Paulo`.
- **K5.** The approved style uses Hanken Grotesk and a navy header card; neither is in the code (D9). **Resolution:** existing tokens and font only.

## Risks / Trade-offs

- [Customer menu limited to loaded orders] A customer whose orders are on unloaded pages is not offered. → Accepted (DEC3), with the note on screen and the follow-up.
- [Customer menu lost on reload] (D5) → Known limit, stated in the pull request; the selected customer stays listed.
- [Failure block copied from S2-02] Two copies until the follow-up. → D7 follow-up.
- [Simulated API only] MSW and Playwright cannot prove the backend's scope or the real cursor. → Check by hand against the backend branch `S2-09-my-orders` before the pull request.

## Migration Plan

No data migration. Deploy after the backend change `s2-09-my-orders`. Rollback restores the previous build; `/pedidos` shows the placeholder again.

## Test plan

- **Unit:** schemas against valid and invalid backend bodies; endpoints with MSW (paths, only defined filters, cursor unchanged); query keys per actor and filter; status labels, reason texts, date formatting in two browser zones, customer options (dedupe, order, keep, selected fallback).
- **Screens:** through the router with `RequireIdentity`, MSW and Testing Library, one test per spec scenario: access per role and no request, builder routes, list content, filters and address, options, pages, states, retry without a second request, detail, history, unavailable and malformed ID.
- **Playwright and axe:** keyboard flow, back button and reload with filters, 375 px layout without horizontal scroll, axe on list, failure, detail and unavailable screens.
