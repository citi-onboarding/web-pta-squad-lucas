---
change_id: s2-06-erp-outcomes
date: 2026-12-04
status: in-progress
owners: [João]
tags: [orders, erp, submission]
related_adrs: [ADR-0013]
openspec_change: openspec/changes/archive/2026-12-04-s2-06-erp-outcomes/
---

# Show ERP send outcomes on the order screen

## Objective

Align the order send flow with the Docudata card: show the order status, explain
that retrying does not duplicate an order that was not created, and tell the
actor why the ERP refused an order.

## Change made

The submission schema now requires `reasons` on an ERP refusal, as a nonempty
list of unique reasons from a closed set, in both the status `outcome` and the
`409` problem. A status chip component derives its text from the submission
status. The refusal notice maps each reason to Portuguese text using the
description of the draft item identified by `productId`. The retry note joins
the other fixed send messages. No new route, query or endpoint was added.

## Resulting behavior

- The order screen shows the text chip “Enviando”, “Enviado ao ERP” or “Erro de
  envio”. A sent order also shows the ERP number and final amount. An editable
  draft shows no chip.
- An error where the order was not created shows the note “O pedido não foi
  criado no ERP. Tentar de novo usa a mesma chave de envio: não duplica.” and
  “Tentar de novo”.
- An uncertain result shows “Erro de envio” and “Não foi possível confirmar o
  envio ao ERP”, without the note, and offers “Tentar de novo”.
- A retry after an uncertain result can end as a sent order, an ERP refusal, a
  price review or another error.
- An ERP refusal returns the editor to the draft and shows “O ERP recusou o
  pedido.”, one “Motivo: …” line per reason and “Ajuste o item e envie de novo.”
  or “Ajuste o pedido e envie de novo.”. A reason without an identifiable item
  says “um dos itens”. The refusal survives a reload and clears when the draft
  changes. Raw ERP text is never shown.

## Impact

- The web needs the backend change that emits `reasons` on `order-erp-refused`
  and separates `retry-send` from `reconcile`. Both ship together, because the
  web requires `reasons` and has no fallback without them.
- The change is local to the orders feature and reversible. The only external
  surface is the API contract already recorded in the backend change.
- Security is unchanged: the reasons are closed codes mapped locally.

## Validations executed

Run in `.s2-06-web` on branch `S2-06-order-send` at `53fe9d6` with the local
diff. `pnpm` is not on the PATH of the executor, so a temporary shim outside
the repository mapped `pnpm <script>` to `npm run <script>` and `pnpm exec` to
`npx`.

- `pnpm format:check` → `All matched files use Prettier code style!`.
- `pnpm verify` → `Test Files 68 passed (68)`, `Tests 656 passed (656)`,
  `Totals: 10 passed, 0 failed (10 items)`. Typecheck, lint, strict
  specification validation and the skills check exited 0.
- `pnpm test:coverage` → 656 tests passed. Global coverage was 74.66%
  statements, 87.6% branches, 84.9% functions and 74.93% lines. The configured
  thresholds passed.
- `pnpm build` → typecheck and the Vite production build exited 0.
- `CI=1 pnpm test:e2e --reporter=list --retries=0` → `108 passed (6.2m)`,
  including the new status chip and refusal flows at 390 px with axe.
- `pnpm exec openspec validate s2-06-erp-outcomes --strict` → valid.
- Integrated demonstration with the real backend API (worktree at `4b6b7ae`),
  disposable PostgreSQL 17, a simulated HTTPS ERP and the Vite dev server,
  driven by Playwright Chromium at 390 px, with a successful synchronization
  recorded so no synchronization warning appears. The four scenes passed: a
  normal send, a persistent ERP `503` followed by “Tentar de novo” and success,
  a `422` on `itens[0].quantidade` showing the quantity reason and then a
  successful resend after adjusting it, and a changed price confirmed before
  sending. Axe (WCAG 2.0/2.1 A and AA) reported zero violations and no
  horizontal scroll in all seven stable states checked. The simulated ERP
  received 1, 4, 2 and 1 POSTs for the four portal orders (the `503` order
  includes three automatic attempts plus the retry; the price review sends
  nothing before confirmation) and stored exactly four orders, one per portal
  order, all with the same key per order.

## Related artifacts

- [Proposal](../../openspec/changes/archive/2026-12-04-s2-06-erp-outcomes/proposal.md)
- [Orders specification delta](../../openspec/changes/archive/2026-12-04-s2-06-erp-outcomes/specs/orders/spec.md)
- [Design](../../openspec/changes/archive/2026-12-04-s2-06-erp-outcomes/design.md)
- [Tasks](../../openspec/changes/archive/2026-12-04-s2-06-erp-outcomes/tasks.md)
- [Integrated demonstration](evidence/s2-06-erp-outcomes/integrated-demo.gif)
- ADR: Not applicable. The change is local and reversible, and has no web
  trade-off to record. The backend updates ADR-0013 for the contract.
- Previous change: [s2-06-order-send](s2-06-order-send.md).

## Usage

Open a draft at `/pedidos/:id/editar` and choose “Enviar ao ERP”. On an error,
choose “Tentar de novo”. After a refusal, adjust the listed items and send
again.

## Implementation notes

Not applicable. The change adds no dependency, and its only known limitation is
that it requires the matching backend change.
