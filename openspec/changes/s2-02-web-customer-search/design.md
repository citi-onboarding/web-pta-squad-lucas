## Context

See `proposal.md`. `/clientes` is in the menu of `SELLER`, `MANAGER` and `FINANCE` and has no entry in `featurePages` (`src/app/routes/role-page.tsx`). Pages with a parameter have their own route, as `/pedidos/novo` does. Features receive an `ApiClient` from `src/app/routes`.

Contract consumed (backend `openapi.json`, change `s2-02-customer-search`):

- `GET api/v1/customers?q=` → `{ customers: [{ id, erpId, name, cnpj, city, state, segment, status, seller: { id, name } | null }] }`, at most 20; `400`, `401`, `403`.
- `GET api/v1/customers/{id}` → the same identity plus `erpSellerName`, `credit`, `overdueReceivables`, `newOrder`, `risk`; `400`, `401`, `403`, `404`.

## Goals / Non-Goals

**Goals:** a `customers` feature with an injected client; search and card that never show another person's cached data; safe failure texts.

**Non-Goals:** a general table or search component, pagination, prefetching, changes to the order builder or to the shared client.

## Decisions

### D1. Feature and routes

`src/features/customers/` with `types/`, `api/`, `queries/`, `lib/` and `components/` (`customer-search-page.tsx`, `customer-detail-page.tsx`). One feature, because both screens share the types, labels and formatting, and features cannot import each other. `src/app/routes/customers-route.tsx` serves `/clientes` through `featurePages`; `customer-detail-route.tsx` serves a new `/clientes/:id` route, refuses other roles without a request and keeps the shell and the ERP badge. `role-access.ts` is unchanged.

### D2. Queries

Keys: `["customers", "search", userId, role, text]` and `["customers", "card", userId, role, id]`, because the answer depends on the portfolio. The card uses `refetchOnMount: "always"`. `networkMode: "always"`; one retry for connection and server failures only. No previous data is kept for a different text.

### D3. Response validation

Zod at the feature boundary; unknown fields ignored. `status` is the four published values; `dueDate` is `z.iso.date()`; amounts are integers. `newOrder` is `allowed: true` with `reason: null`, or `allowed: false` with one of the two reasons, as the backend specification states (the published schema is looser). `risk` is accepted as any value and not read, so that filling it later does not break the card.

### D4. Failure texts

Chosen from the status. `getFailureReason` supplies the connection, server and rate limit texts; its `400` text is about sign-in, so `400` has its own handling. Server text is never rendered.

### D5. Formatting

Amounts use `formatCents` from `src/shared/lib/format-cents.ts`, promoted there by S2-07 (#20). `formatCnpj` and the due date formatting stay in the feature, since no other feature needs them yet.

### D6. No ADR

Local and reversible, no dependency, no change to a boundary.

### D7. Who sees the seller

An explicit list of roles, `MANAGER` and `FINANCE`, decides it (`lib/sees-sellers.ts`). "Everyone but `SELLER`" was rejected: a role added later would see seller names without anyone deciding it. Adding a role to the list is a change of this specification.

### D8. A retry keeps the failure on screen

A failed first request leaves the query without data, so a retry resets its error and the failure block would unmount, taking the keyboard focus with it. The page keeps the last failure of the current text (or card) while the retry is in flight and passes `retrying` to `RequestFailure`: the block stays, the action is marked `aria-disabled`, stays focusable and ignores activation (a second `refetch` cancels the first only when the query already has data, and would then send another request; without data the request in flight is reused). The failure is dropped when the answer succeeds, or replaced when it fails again. Rejected: moving the focus by script (against U9) and a `disabled` button (it loses the focus).

### D9. Retry rule differs from orders on purpose

`lib/is-transient.ts` retries connection and server failures only; an answer that breaks the contract would fail the same way again. The orders feature counts that answer as transient on purpose: for an order submission it means the request may have reached the server (RN-07). The two rules answer different questions, so they are not merged into `src/shared`.

## UI decisions (proposed defaults, for approval)

| #   | Topic                       | Default                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| U1  | Debounce and minimum        | 300 ms; Enter searches at once; an empty text lists the customers; any other text, 1 character included, is searched after the pause, with no hint (changed by `redesign-customer-search`, D6)                                                                                                                                                                                                                            |
| U2  | States                      | "Buscando clientes…" (no stale rows); "Nenhum cliente encontrado." + "Digite os acentos como no cadastro."; "Não foi possível buscar os clientes." + reason + "Tentar novamente"; at 20, "Mostrando 20 clientes. Refine a busca para ver outros." The count reads "1 cliente encontrado" or "N clientes encontrados"                                                                                                      |
| U3  | Columns                     | Cliente (link), Código, CNPJ, Cidade/UF, Situação; Vendedor only for `MANAGER` and `FINANCE` (D7), "Sem vendedor" when none. No segment in the list. A table; on narrow screens it scrolls inside its own focusable region                                                                                                                                                                                                |
| U4  | Status labels               | Ativo, Bloqueado, Inativo, Prospecto, always as text                                                                                                                                                                                                                                                                                                                                                                      |
| U5  | Negative available credit   | Minus sign kept, in the failure color, plus "Limite excedido em R$ X"                                                                                                                                                                                                                                                                                                                                                     |
| U6  | Overdue list                | Table: Título, Parcela, Vencimento, Valor, Atraso ("1 dia", "30 dias"), in the server order; "Nenhum título vencido."                                                                                                                                                                                                                                                                                                     |
| U7  | Disabled reasons            | "Pedido indisponível: o cliente está bloqueado." / "… está inativo." / "… ainda é um prospecto." / "Pedido indisponível: o financeiro não monta pedidos." The control stays focusable (`aria-disabled`) and is described by the reason. If the customer is `ACTIVE` and the server still answers `customer-not-active`, which is not expected, the reason is the neutral "Pedido indisponível: o cliente não está ativo." |
| U8  | Risk space                  | Section "Risco de perda" with "Ainda não disponível."                                                                                                                                                                                                                                                                                                                                                                     |
| U9  | Keyboard and screen readers | Labelled field in a `search` landmark; result count ("1 cliente encontrado" / "N clientes encontrados") in a `status` region; native links and tables; no autofocus and no focus moved by script. Pressing "Tentar novamente" keeps the failure block and the focus on the action until the answer arrives (D8)                                                                                                           |
| U10 | 404, 401, 403               | 404 (and 400 on the card): "Cliente não encontrado." + "Voltar à busca"; 401: session checked again, redirect to sign-in; 403: no data, "Você não tem acesso a esta página", session checked again                                                                                                                                                                                                                        |
| U11 | `?q=`                       | Yes, replacing the history entry; "Voltar à busca" returns to the same text                                                                                                                                                                                                                                                                                                                                               |
| U12 | Seller on the card          | Shown only to `MANAGER` and `FINANCE` (D7), who see the seller, or "Sem vendedor" plus "Vendedor no ERP: <name>"                                                                                                                                                                                                                                                                                                          |
| U13 | Card layout                 | Navy header with the name, "Código" and "Situação" chips and "Novo pedido" (disabled reason below the header); "Crédito" tiles and usage bar; CNPJ, Cidade/UF, Segmento (and Vendedor) card; overdue table; risk card. Tiles sit one, two or four to a row by the card width, and amounts never wrap. Colors are theme tokens in `src/shared/styles/globals.css`. Status dots are decorative; the word is always written  |
| U14 | Credit usage bar            | Open and overdue parts with a legend and a spoken description; shown only for a limit above zero (empty when nothing is committed); above the limit the parts fill it in proportion and the percent stops at 100; a nonzero open part is at least 4 px. The share is the pure function `creditUsage`. Rejected: deriving "no bar" from its zeros, which also occur with a positive limit and no debts                     |
| U15 | Visible percentage          | "<N>% do limite comprometido" at the right end of the legend row (wraps under it when narrow), muted 13 px semibold, same `committedPercent` as the description, not hidden from assistive technology. Rejected: percentage only in the spoken description                                                                                                                                                                |

## Privacy note (U11)

The searched text, which can be a company name or a CNPJ, stays in the browser history and may reach a web server access log when an address with `?q=` is loaded directly. This was accepted when U11 was approved.

## Risks / Trade-offs

- [The search text is in the address and history, and may reach the web server log] → Accepted with U11; the alternative is memory-only state, which loses the search on reload.
- [The card shows the last ERP synchronization; the credit check of the order builder may differ] → The ERP badge stays above the card.
- [Receivables issued before 2026-10-01 are missing from the backend copy] → No notice on screen by default (open question 2).
- [Exactly 20 matches also show the refine message] → The contract does not say whether more exist.
- [Simulated API only] → MSW and Playwright cannot prove cookies, portfolio or timing; check by hand against a running backend.
- [`e2e/erp-sync-status.spec.ts` expects a single `status` region on `/clientes`] → The search renders its `status` region only when it has a message to show.
- [Existing tests expect the placeholder on `/clientes`] → Move those cases to a page still under construction.

## Migration Plan

Deploy after the backend routes are published. Rollback is reverting the change; nothing is stored.

## Open Questions

None blocks the work; each has a default.

1. The backend assumptions A1 to A10 (roles, portfolio, order of results) are not confirmed yet. Default: build on the published behavior.
2. Should the card warn that old receivables are missing? Default: no.
3. Zero or negative receivable amounts are shown as received (open question in the backend design).
4. The shape of `risk` is not published. Default: not read (D3).
