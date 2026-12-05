## Context

The draft editor derives the visible state from the send error, the persisted status and the draft. A send error with a transient HTTP status (any 429, 408 or 5xx, or a connection or contract failure) is treated as an unknown outcome and shown as an unavailable verification. The status screen of an order outside `DRAFT` receives no send error, so a failed recovery is only followed by a status read. The backend never reports `nextAction: "none"` for `SENDING` or `SEND_ERROR`, but a `SENDING` order whose lease expired reports `retry-send` or `reconcile`.

## Goals / Non-Goals

**Goals:** Give every submission failure a truthful message and an available next action, using texts the application already uses where they exist.

**Non-Goals:** Hide the send action for the `Retry-After` period, change the transient classification used by saves, or render the status history.

## Decisions

### Recognize the rate limit before the unknown outcome

A `429` answer to a submission request is classified as rate limited before the unknown-outcome check. A rate limit proves that the backend did not start the attempt, so the order state is unchanged. The message reuses the shared failure text for `429`. The send action stays available because the backend keeps enforcing the limit and the message asks the seller to wait.

Rejected: disabling the action until `Retry-After` expires. It adds a timer per order, and the backend already refuses early attempts.

### Show recovery failures on the status screen

The status screen receives the latest recovery error. When the error is not a recognized submission outcome, it shows "Não foi possível concluir a nova tentativa." followed by the shared failure reason. Recognized outcomes (uncertain, unavailable, refusals) keep being read from the persisted status, so the screen never shows two explanations for the same result.

### Recovery availability wins over the in-progress label

The chip and the outcome text check for an available recovery (`retry-send` or `reconcile`) before the `SENDING` status. "Enviando" is shown only while a request of this visit is pending or the status reports `wait`.

### Price changes without readable details ask for a status read

When the send answer reports changed prices but the status read that carries the review failed, the editor shows "Os preços mudaram no ERP. Consulte a situação para revisar os novos preços." and "Consultar situação", and hides the send action. Sending again without the confirmation would only repeat the refusal.

### Unreadable status of an order outside the draft

When the draft is no longer editable and the status read failed, the screen shows "Não foi possível consultar a situação do pedido." with "Consultar situação", instead of only the not-editable notice.

### Exception to "Tentar de novo"

When the outcome of a send is unknown and the status cannot be read, the editor shows "Erro de envio", "Não foi possível confirmar o envio ao ERP" and "Consultar situação". It does not offer "Tentar de novo", because the web cannot tell whether the backend still holds the attempt.

## Risks / Trade-offs

- A seller who ignores the rate limit message can still press the action and receive the same message until the minute ends.
- The chip on the editor during a send duplicates the "Enviando ao ERP…" text, as the status screen already does.

## Migration Plan

Deploy after the backend change that adds the rate limit (backend PR #26, `61bdbb3`). Rolling back restores the previous messages and has no data impact.
