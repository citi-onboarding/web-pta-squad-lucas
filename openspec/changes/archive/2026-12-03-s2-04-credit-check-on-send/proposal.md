## Why

The S2-04 card asks for a block on the order builder that shows either the send button or the reason it is blocked, checked against current ERP data at the moment of sending.

## What Changes

- Offer "Enviar ao ERP" when the draft has items, the saved decision is allowed and no save is pending or failed.
- On activation, ask the API for the credit check with `source=erp` and show the block reason and amounts, the unavailability with a retry, or that the credit is confirmed and sending is not yet available.
- The block lives in `credit-status.tsx`, replacing `credit-summary.tsx`.

In scope: the check and its states. Out of scope (non-goals): submitting the order or claiming it was sent (S2-06).

## Capabilities

### New Capabilities

### Modified Capabilities

- `orders` — The builder offers the send action and checks the current credit.

## Impact

- Order builder UI and one new API read, provided by the backend change of the same name. The saved `creditDecision` keeps driving the immediate view.
