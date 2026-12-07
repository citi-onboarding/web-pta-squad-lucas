## Why

The order builder shows available credit, but sellers and managers need to understand whether the saved draft can pass the credit check and why it would be blocked.

## What Changes

- Show “Crédito liberado” on an eligible saved draft beside the existing amount comparison.
- Explain a block caused by customer status. When an active customer's total is above the available credit, show the available credit, total and excess in reais.
- Update the displayed decision after successful autosaves and when reopening a saved draft. Authorized actors can continue editing and saving blocked drafts.
- S2-06 introduces the “Enviar ao ERP” action and connects the editor to submission. US-008 covers finance approval.

## Capabilities

### New Capabilities

### Modified Capabilities

- `orders` — Credit eligibility and block reasons in the seller's order editor.

## Impact

- The existing orders API returns the decision with the authorized draft. The web application validates it and presents the amounts in reais using the existing editor layout.
- The backend owns credit and customer status evaluation. The editor uses the existing actor access and per-actor draft cache and the injected orders API client.
- Changes are visible in the existing editor at desktop and mobile widths. Evidence covers approval, amount block and status block.
