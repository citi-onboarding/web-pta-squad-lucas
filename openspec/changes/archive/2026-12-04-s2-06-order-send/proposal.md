## Why

The builder can currently verify ERP credit. Sellers and managers need to send the order from that same screen and see whether the ERP accepted it, even after a reload or interrupted request.

## What Changes

- Make “Enviar ao ERP” submit an eligible saved draft and show the ERP number and final ERP amount on success.
- Surface credit and item refusals, changed prices and retryable or uncertain outcomes. Require approval of the new line prices before sending.
- Restore the submission state from the backend after a reload or timeout. Offer “Tentar de novo” when recovery is available.
- Keep the order list and history display for S2-09 and finance approval outside this change. Automated tests use simulated orders.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `orders` — Submit from the builder, confirm changed prices, and display or recover submission outcomes.

## Impact

The builder consumes the backend submission and status contracts using the authenticated API client. ERP credentials stay on the backend. Status messages use Portuguese and the flow remains keyboard-accessible on narrow screens. Simulated ERP evidence covers successful and failed submission.
