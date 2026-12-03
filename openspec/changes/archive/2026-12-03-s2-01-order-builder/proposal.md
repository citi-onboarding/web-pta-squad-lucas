## Why

Sellers need to enter an order once, see its cost against available credit and switch between drafts without losing work.

## What Changes

- Add a seller-only order builder that can start a new draft for a customer or reopen a specific saved draft.
- Let the seller find active products, edit quantities and remove items. Save valid changes automatically and show totals alongside available credit.
- Define the handoff from the customer detail page and reserve the submission area for the credit and ERP submission features.
- S2-02 owns the customer detail page. S2-04 and S2-06 own the credit decision and submission behavior. S2-09 owns the general order list and status history UI.

## Capabilities

### New Capabilities

- `orders`: Choose, build and resume a draft using ERP catalog products and prices.

### Modified Capabilities

## Impact

- Add protected routes and an orders feature that uses the S2-01 backend contract for draft creation, retrieval, item updates and active-product search.
- Use the current seller session. The backend enforces ownership and portfolio access.
- The builder must be accessible on a 390 px viewport. Its API responses are validated before display.
