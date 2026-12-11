## Why

The customer card shows credit and overdue titles read from the local database, which the ERP sync refreshes on a schedule. Between two syncs a seller can open a card that is hours old, right before building an order (task S3-09). The backend now offers `POST api/v1/customers/{id}/refresh`, which reads the customer and its first page of receivables from the ERP at once and answers with the updated card. The web needs a way to ask for it and to say how fresh the data on screen is.

## What Changes

- Add a "refresh" action on the customer card (`/clientes/:id`) that asks the server to read the customer from the ERP and replaces the card on screen with the answer.
- Show when the card was last read from the ERP, from the new `erpRefreshedAt` field, or say that no time is recorded when it is `null`.
- While a refresh is running, keep the button disabled and labelled "Atualizando…". A refresh can take close to 2 minutes, so the request does not time out before 4 minutes.
- On a failure, keep the current card on screen and show a short, safe message. The server's text is never shown.
- Let the web server keep the refresh request open for up to 5 minutes. Today the `/api/` proxy closes any request that waits more than 60 seconds for the backend (nginx default), which would cut a slow refresh with a `504` before the backend answers. Only the refresh address gets the longer wait; the rest of `/api/` stays as it is.
- Extend the card contract with `erpRefreshedAt` (required, ISO date-time in UTC or `null`), validated with Zod on both `GET api/v1/customers/{id}` and the refresh answer, which share one card schema.

### In Scope

- The refresh action, its states and messages on the customer card, with their tests (Vitest, Testing Library, MSW, and Playwright with axe).
- The `erpRefreshedAt` field in the card schema and its display.
- Handling of the refresh statuses `200`, `400`, `401`, `403`, `404`, `500`, `502` and `503`.
- The Nginx template and its container check for the longer wait on the refresh address.

### Out of Scope

- Any backend change, and the search list (`GET api/v1/customers`), which does not carry `erpRefreshedAt`.
- Refreshing several customers at once, automatic or scheduled refresh, and polling.
- Cancelling a refresh in progress, and retrying automatically.
- Handling a `409`: the backend does not return it. Two simultaneous refreshes of one customer wait for the same ERP read and both answer `200`.
- Changing who can see the card or the role menu.

## Capabilities

### New Capabilities

<!-- None -->

### Modified Capabilities

- `customers`: the card gains a last-read-from-ERP time and a refresh action with its outcomes.

## Impact

- **Business:** a seller or manager can bring a customer's credit and overdue titles up to date before deciding on an order, without waiting for the next sync. The card always tells how old its data is.
- **Security:** the session cookie is used as in the other calls; the request has no body and a relative path built from the customer id with `encodeURIComponent`. The server is the authority on roles and portfolio. Error text from the server is never rendered, so internal messages from the ERP integration cannot reach the screen. When the ERP moves the customer to another seller, the refresh answers `404` for the previous seller: the data was saved, but the customer left that portfolio, and the message must not reveal more than that.
- **API contract:** consumes `POST api/v1/customers/{id}/refresh` (no body; documented `200`, `400`, `401`, `403`, `404`, `502`, `503`; an unexpected `500` is also handled) and the new `erpRefreshedAt` of `GET api/v1/customers/{id}`. The final names come from the backend S3-09 contract; the backend `openapi.json` was not published yet when this change was written, so the names must be checked against it before archiving.
- **Compatibility:** `erpRefreshedAt` is required in the card schema. A backend that does not send it yet would make the card fail validation, so the web must be released after the backend.
- **Performance:** each refresh makes at least two ERP calls on the server and can wait on `429` per call. The worst case is close to 2 minutes, with a theoretical ceiling of about 100 seconds per call. Two default limits do not fit this request: the 10-second client timeout and the 60-second wait of the `/api/` proxy in `nginx.conf.template`. Both are raised for the refresh request only. Any other proxy between the browser and the backend (for example a platform edge) must also allow 5 minutes; this is not verifiable from this repository.
- **Dependencies:** no new package.
