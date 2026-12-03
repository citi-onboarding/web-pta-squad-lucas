## Why

Managers need to build orders and continue saved drafts from the same portal screens used by sellers. The editor needs to accept drafts whose seller is unassigned.

## What Changes

- Enable the existing selector and editor for managers, using the backend to determine which drafts each role may access.
- Accept a null seller ID when opening a draft or receiving an autosave response.
- Keep the current order URLs, editing behavior, and ERP and credit scope.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `orders`: Manager access to the builder and support for drafts without a seller.

## Impact

Update the route guard and the runtime draft schema. Coordinate the API rollout with the backend. The customer card entry, credit enforcement and ERP submission remain in their respective changes.
