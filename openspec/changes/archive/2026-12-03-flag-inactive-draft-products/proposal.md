## Why

When a product saved in a draft is deactivated in the ERP, every later save of that draft is refused, and the builder only says that the server refused the items. The actor cannot tell which line to remove, so the draft is stuck (RN-04). The unavailable-draft message also mentions "your portfolio" to managers, who have none.

## What Changes

- Flag each draft line whose product is inactive, with an explanation that it must be removed before the draft can be saved.
- Explain an item save refused because of an inactive or missing product with its own message, instead of the generic refusal.
- Use a role-neutral message when a draft is unavailable.

### In Scope

- Draft editor display of inactive products and the refusal message for them.
- The unavailable-draft message.

### Out of Scope

- Removing inactive products automatically: the actor decides.
- Any API change: the API already returns `product.active` for each item and the `invalid-draft-product` problem type.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `orders`: Inactive products in a saved draft are identified and their save refusal is explained.

## Impact

- **Business:** A seller or manager can unblock a draft by removing the flagged line, instead of guessing.
- **Security:** None. Server text is still never displayed.
- **API contract:** Unchanged. The web reads fields and problem types the API already provides.
