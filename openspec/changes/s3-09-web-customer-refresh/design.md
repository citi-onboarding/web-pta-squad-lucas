## Context

See `proposal.md` for the motivation and `specs/customers/spec.md` for the requirements.

- The card is `src/features/customers`: `getCustomer(client, id)` validates the answer with `customerCardSchema`, and `customerCardQueryOptions(client, reader, id)` keys it by `["customers", "card", reader.id, reader.role, id]`. `CustomerDetailPage` owns the query and renders `CustomerCardView`.
- The shared client aborts any request after 10 seconds unless `timeoutMs` is given per request. A failed answer becomes an `ApiError` with `status`; the server's text lives in `error.message` and `error.body` and is never rendered by this feature (`RequestFailure` picks its reason from the kind of failure).
- `401` and `403` are reported through `useFailureStatus`, which calls `onSessionRefused` once per failure, and the card is not drawn for them.
- The static container is Nginx. `location /api/` proxies to the backend with no `proxy_read_timeout`, so the default of 60 seconds applies.
- The backend refresh reads the customer and the first page of receivables from the ERP, waits on `429` per call, and can take close to 2 minutes (theoretical ceiling around 100 seconds per call, at least two calls). Concurrent refreshes of one customer share one ERP reading and all answer `200`; there is no `409`.

## Goals / Non-Goals

**Goals:**

- Show the last ERP reading time on the card and offer a refresh whose outcome the person can always understand.
- Keep the current card on screen through every failure.
- Keep to the existing architecture: injected `ApiClient`, Zod at the endpoint, TanStack Query for the server state, no copy of the card in another store.

**Non-Goals:**

- A shared "long request" mechanism for other features, or a change of the default client timeout.
- Cancelling a refresh, or recovering the progress of one after the page is closed.
- Refreshing from the search list.

## Decisions

### D1. One schema for both answers, with `erpRefreshedAt` required and nullable

`customerCardSchema` gains `erpRefreshedAt`: a date-time string with `Z` or a numeric offset, `nullable()`, not optional. `getCustomer` and the new `refreshCustomer` both parse with it, so the two answers cannot drift apart. The value stays a string and is parsed with `parseAbsolute` only to be displayed, as the rules of the repository ask. A refinement rejects a string that `parseAbsolute` cannot read, so a malformed time fails at the endpoint boundary and not while rendering.

- _Alternative: optional field._ Rejected: the contract says the field is always present, and a missing one is a backend regression that must be visible.
- _Alternative: transform to a timestamp number in the schema (as `erp-sync` does)._ Rejected: it would change the card type for every consumer for no gain; the card has one place that shows the time.

`parseAbsolute` accepts at most 3 fraction digits. If the backend sends more (for example 6, or 7 from some runtimes), the whole card would fail the contract. The change must check this against the backend `openapi.json` and its example before archiving; if it is a risk, the refinement and the formatter will first normalise the fraction instead of relaxing the repository rule.

### D2. `refreshCustomer` is an `api/` function with a 5-minute request timeout

`api/refresh-customer.ts` receives the `ApiClient`, sends `POST api/v1/customers/${encodeURIComponent(id)}/refresh` with no body and `schema: customerCardSchema`, and passes `timeoutMs` of 300 000 (a named constant). The contract says no less than about 4 minutes, or none at all.

- _Alternative: no timeout._ Rejected: the shared client always creates a timer from a number, so "none" would need a change in shared code, and a request that never ends would keep the button disabled forever when a proxy drops the connection without an answer.
- _Alternative: raise the default for every request._ Rejected: it would delay failure feedback everywhere else.

No automatic retry: a mutation does not retry by default, and a repeated refresh would multiply ERP calls.

### D3. A mutation, with the cache updated in its own `onSuccess`

`queries/customer-refresh-mutation.ts` exports `customerRefreshMutationOptions(client, reader, id, queryClient)`. On success it cancels an in-flight card fetch for the same key and calls `setQueryData` with the answer, so the card on screen is the refresh answer and nothing else holds a copy. The handler sits in the options, not in the `mutate` call, so that a refresh whose page was left still updates the cache when the answer arrives. `networkMode: "always"` as in the card query.

- _Alternative: invalidate the card query and fetch again._ Rejected: it would repeat a request that already returned the whole card, and a failing second request would hide a successful refresh.
- _Alternative: keep the refreshed card in component state._ Rejected: the repository forbids duplicating query results outside TanStack Query.

### D4. In-flight rule: one request per customer, unavailable but focusable action

While the mutation is pending the action reads "Atualizando…" and is `aria-disabled` (not `disabled`), and activation is ignored, as `RequestFailure` does for "Tentar novamente": the focus is kept and no second request is sent. The server would answer both with `200`, but the person would pay twice in ERP calls and wait.

### D5. Failure message chosen from the status only

A pure function maps a failure to a message and takes the current `erpRefreshedAt`:

| Failure                                                                                      | Message                                                                                                                            |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `ApiError` 502 or 503                                                                        | "Não foi possível atualizar agora. Mostrando dados de [date-time]", or "Não foi possível atualizar agora." when the time is `null` |
| `ApiError` 404                                                                               | "Este cliente não está mais disponível para você"                                                                                  |
| `ApiError` 401 or 403                                                                        | no message here: the refusal flow below                                                                                            |
| anything else (400, 500, 504, `409`, other statuses, no answer, answer outside the contract) | "Não foi possível atualizar o cliente."                                                                                            |

The date is the `erpRefreshedAt` of the card on screen, which a failed refresh leaves untouched. Server text (`error.message`, `error.body`) is never read. `ApiContractError` and connection failures use the generic message, because the data on screen are unchanged and the person can try again.

A `404` after a refresh means the ERP moved the customer to another seller and the data were saved. The card on screen is not removed: the person is told, and the next opening of the card answers `404` and shows "Cliente não encontrado." as today.

### D6. A refused session hides the card as for a failed load

For `401` and `403` the page reuses what it does for a refused card: `onSessionRefused` is called once, and the card values are not shown, with the shared `RequestFailure` block (`403` shows the no-access text). The page therefore treats a refusal of the refresh as the failure of the card.

- _Alternative: keep the card and only show a message._ Rejected: it breaks "authentication failures follow the same flow as other screens" and would leave customer data on a screen whose session is gone.

### D7. Where it renders

The page owns the mutation (it has the client, reader, id and `onSessionRefused`) and passes a small `refresh` prop (state, handler, message) to `CustomerCardView`, which draws a bar right under the header: "Dados do ERP lidos em dd/mm/aaaa hh:mm" (or the no-time text), the "Atualizar" button and a persistent `role="status"` region for the outcome. The region exists before any message, so assistive technology announces the text when it appears; the failure text is not `role="alert"`, which would take over the speech for a recoverable situation. The action is shown to every role that sees the card (`SELLER`, `MANAGER`, `FINANCE`); the server decides and answers `403` otherwise. The format helper for the time lives in the feature (`lib/`), because a feature may not import another feature, using `parseAbsolute` and `Intl.DateTimeFormat("pt-BR")`.

### D8. Nginx: a dedicated location for the refresh address

`nginx.conf.template` gets a `location ~ ^/api/v1/customers/[^/]+/refresh$` with the same `resolver`, `set $api_upstream` and proxy headers as `/api/`, plus `proxy_read_timeout 300s`. A regex location takes precedence over the prefix `location /api/`. `proxy_send_timeout` is left at its default because the request has no body. The repeated proxy lines are the price of a narrow change; the alternative of raising the timeout of every `/api/` request would let a hung backend hold connections open for five minutes on every route.

- _Alternative: a shared include file for the proxy lines._ Rejected for now: the file is rendered with `envsubst` from a single template, and a second template file adds moving parts for one repeated block of five lines.

The behavior is checked by building the image and running it against a backend that answers after a delay, as the repository asks for any Nginx change.

No ADR is expected: the decisions are local to the `customers` feature and to one Nginx location, and they are reversible. This is re-evaluated at closing.

## Risks / Trade-offs

- [The backend deploys later than the web, so `erpRefreshedAt` is missing and every card fails validation] → release the backend first; the card failure is loud and safe, not partial.
- [A proxy outside this repository, such as a platform edge, closes the request earlier than 5 minutes] → the web shows the generic message and the data on screen stay valid; verify the limit with the deployment owner. The backend may still finish and save the data.
- [The person leaves the card while a refresh runs] → the cache update still happens (D3) and the card is requested again on the next opening anyway.
- [The browser tab is put to sleep during a 2-minute wait] → the request may fail with no answer; the generic message appears and a new refresh is possible.
- [More than 3 fraction digits in `erpRefreshedAt`] → see D1; checked against the backend `openapi.json` before archiving.
- [The Nginx regex does not match a future change of the refresh address] → the e2e/container check fails loudly on a slow answer; the address is part of the contract.
- [Showing the stale card after a `404`] → intended and told to the person; reopening the card shows the usual "not found".

## Migration Plan

Release after the backend S3-09 is deployed. Rollback: revert the web release; the backend change is additive. The Nginx change is rolled back with the same release.

## Open Questions

- The final field and response names are taken from the pasted backend contract; the backend `openapi.json` was not published yet. Compare them with the file on the backend branch when it is reachable and record every difference in the change document.
