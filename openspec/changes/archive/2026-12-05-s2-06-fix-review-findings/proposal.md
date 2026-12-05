## Why

The review of the S2-06 web pull request found submission states that mislead or leave the seller without feedback. The backend now limits sends per user and answers `429 order-send-rate-limited`, which the web shows as a verification failure. A failed recovery, a price review whose details cannot be read, and an order whose status cannot be read leave the screen unchanged or without an action. Some status texts also contradict each other.

## What Changes

- Show "Muitas tentativas em pouco tempo. Aguarde um minuto e tente novamente." with "Erro de envio" when a send or a recovery is rate limited, instead of the verification failure.
- Show why a recovery failed when the backend answers with an error that is not a submission outcome (rate limit, server, connection or contract failure).
- Show "Erro de envio" and the retry guidance for an in-progress order whose recovery became available, instead of "Enviando ao ERP…".
- When the ERP reports new prices but their details cannot be read, explain it and offer "Consultar situação" instead of a send action that repeats the refusal.
- When the order is no longer a draft and its status cannot be read, explain it and offer "Consultar situação".
- Show the "Enviando" status during a send from the draft and "Erro de envio" when the outcome is unknown and the status cannot be read. In that case the action is "Consultar situação", recorded as the one exception to "Tentar de novo".
- Show each ERP refusal reason text once.
- Scope: the order submission screens, their tests and the end-to-end send scenarios. Out of scope: backend behavior, the credit block transition, the history display and the save flow.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `orders`: Submission error states, recovery feedback, the price review without details and the refusal reason list.

## Impact

- Business: the seller always sees what happened and what to do next. The backend still prevents duplicate orders.
- Security: no change. Server text is still never shown, and requests stay relative.
- API contract: the web consumes the existing backend `429 order-send-rate-limited` problem. No new endpoint or field.
- No migration, environment variable or dependency.
