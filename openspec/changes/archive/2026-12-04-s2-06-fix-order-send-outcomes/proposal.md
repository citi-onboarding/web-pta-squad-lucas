## Why

Reloading the order screen while the ERP is being consulted can leave the seller looking at a stale error even after the backend records the final result.

## What Changes

- Show progress and continue reading status when the backend reports that a recovery is running.
- Show the final outcome or offer recovery when the backend makes it available.
- Scope: progress and recovery on the order screen and regression coverage. API redesign, new send actions and changes to the ERP retry policy are out of scope.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `orders`: Cover a reload during recovery from a send error.

## Impact

The existing status API already exposes the wait action. Reads remain authenticated and never submit orders. There are no new routes, credentials, environment variables or dependencies.
