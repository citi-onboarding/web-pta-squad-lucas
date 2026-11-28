## Why

The commercial manager has no screen to see which supply contracts need a notice to the customer and by when (card S1-06, RN-11). The backend already serves the contract list with the notice deadline and a status code (`GET /api/v1/contracts`); the web portal needs to present it.

## What Changes

- Add a contracts list page that reads `GET /api/v1/contracts` and shows one row per contract: customer (name and code), contract number, end of validity, notice period in days, notice deadline, and the status as text.
- Show the badges "com aditivo" and "renov. automática" next to the contract number when the API flags them.
- Build the status text in the web from the status code returned by the API, show a legend with the four statuses, and show every date as DD/MM/AAAA without time zone shifts.
- Preserve the order returned by the API (closest notice deadline first).
- Show loading, error (with a retry action) and empty states.
- Restrict the page and its menu item to the manager role. This depends on the web role protection of F01 (`S1-04-auth-roles`, not merged) and is the last task group, blocked until the rebase on F01.

No **BREAKING** changes.

## Capabilities

### New Capabilities

- `contracts`: manager-facing list of supply contracts with notice deadline and status, including its loading, error and empty states and its role restriction.

### Modified Capabilities

<!-- None. `openspec/specs/` has no existing capability. The F01 authentication change adds its own `auth` capability; this change does not modify it. -->

## Impact

- **Business**: the manager sees which contracts are expired, past their notice deadline, close to it, or on track. Contract registration (F20) and the notices inbox (F22) are separate cards.
- **API contract**: consumes `GET /api/v1/contracts` (backend branch `S1-06-contracts-list`, commit `e98b52c`). The response is an array of `{ id, number, customer: { code, name }, endDate, noticeDays, noticeDeadline, autoRenew, hasAmendment, status: { kind }, daysUntilDeadline }`. Dates arrive as `YYYY-MM-DD`. The backend computes the reference day in America/Recife; the web never computes dates or statuses. No API change is requested.
- **Security**: the response is validated at the feature boundary. The route answers 401 without a session and 403 for non-manager roles after F01; the web hides the menu item and blocks the route for those roles, but the server remains the authority.
- **Code**: new `src/features/contracts` and a route under `src/app`. Menu and route guard changes arrive only after the rebase on F01.

## Out of scope

- Contract registration from the triage flow (F20) and the notices inbox (F22).
- Filters, search, sorting controls and pagination.
- Computing the notice deadline or the status in the browser.
