---
change_id: s2-06-fix-review-findings
date: 2026-12-05
status: in-progress
owners: [Lucas]
tags: [orders, erp]
related_adrs: []
openspec_change: openspec/changes/archive/2026-12-05-s2-06-fix-review-findings/
---

# Truthful submission errors and recovery feedback

## Objective

Give every order submission failure a truthful message and an available next action. This includes the backend rate limit added with backend PR #26.

## Change made

- `isRateLimited` recognizes a `429` before the unknown-outcome check, so a rate-limited send is no longer shown as an unavailable verification.
- The status screen receives the latest recovery error and shows it when it is not a submission outcome. Recognized outcomes are still read from the persisted status.
- The status chip and the outcome text check for an available recovery before the `SENDING` status. A shared `Chip` also shows "Enviando" during a send from the draft and "Erro de envio" for an unknown outcome without a readable status.
- The editor detects changed prices whose details could not be read and asks for a status read. The not-editable branch offers a status read when that read failed.
- ERP refusal reason texts are deduplicated.

## Resulting behavior

- A rate-limited send shows "Erro de envio. Muitas tentativas em pouco tempo. Aguarde um minuto e tente novamente." and keeps the draft and the send action.
- A recovery that fails with a rate limit, a server error or no response shows "Não foi possível concluir a nova tentativa." with the reason, and keeps "Tentar de novo".
- `SENDING` with `retry-send` shows "Erro de envio", the retry note and "Tentar de novo", without "Enviando ao ERP…".
- Changed prices without readable details show "Os preços mudaram no ERP. Consulte a situação para revisar os novos preços." and "Consultar situação" without the send action. The price review appears after a successful consultation.
- An order outside the draft with an unreadable status shows "Não foi possível consultar a situação do pedido." and "Consultar situação".
- A send in progress shows the "Enviando" chip. An unknown outcome without a readable status shows the "Erro de envio" chip with "Consultar situação", which is the recorded exception to "Tentar de novo".
- Repeated refusal reason texts appear once.

## Impact

The web consumes the existing backend `429 order-send-rate-limited` problem. There is no new endpoint, field, variable or dependency. Deploy after backend PR #26.

## Validations executed

- `vitest run src/app/order-send.test.tsx`: Red with 9 failures, all on assertions. Green and Refactor with 69 passed.
- `playwright test e2e/order-send.spec.ts --project=chromium`: Red with the new rate limit scenario failing. Green and Refactor with 7 passed at 390 px, with axe.
- `pnpm test`: 817 passed. `tsc --noEmit` and `pnpm lint`: passed.
- `openspec validate s2-06-fix-review-findings --strict`: valid.
- `pnpm format:check` (with `--end-of-line auto` on Windows): passed.
- `pnpm verify`: typecheck, lint, 817 tests, strict OpenSpec validation of 11 items and `skills:check` passed.
- `pnpm test:coverage`: 817 passed, 75.58% statements and 88.66% branches.
- `pnpm build`: passed.

## Related artifacts

- Proposal: `openspec/changes/archive/2026-12-05-s2-06-fix-review-findings/proposal.md`
- Specification delta: `openspec/changes/archive/2026-12-05-s2-06-fix-review-findings/specs/orders/spec.md`
- Design: `openspec/changes/archive/2026-12-05-s2-06-fix-review-findings/design.md`
- Tasks: `openspec/changes/archive/2026-12-05-s2-06-fix-review-findings/tasks.md`
- ADR: Not applicable. The durable decision is the backend ADR-0013.

## Usage

Not applicable.

## Implementation notes

- The send action stays available during a rate limit. The backend enforces the limit, and the message asks the seller to wait a minute.
- The price review without details checks the send answer directly. The repriced draft is new content, and any edit by the actor resets the send.
