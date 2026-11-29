## Context

See proposal.md — Why. This slice assumes `add-erp-sync-status-badge` is
implemented: `src/features/erp-sync` exists, the application shell is a layout
route, and one browser `ApiClient` is provided from `src/app`.

Relevant facts:

- `createApiClient` already supports `getAuthHeaders` (called on every request)
  and `onUnauthorized` (called on `401` before `ApiError` is thrown). AGENTS.md
  requires auth behavior to stay outside the transport core and to use
  `getAuthHeaders` for Bearer.
- `ApiError` carries `status`, `url`, and response `body` — not request headers —
  so the token does not leak through `reportError`.
- `VITE_API_URL` defaults to another origin (`localhost:3001`); an
  `Authorization` header makes the runs request a CORS preflighted request.
- The admin token is provisional until F01.

## Goals / Non-Goals

**Goals:**

- A token path that never persists the credential and is easy to delete when
  F01 arrives.
- The runs list as server state in TanStack Query, never copied into a store.

**Non-Goals:**

- A reusable auth/session module; F01 will define that.
- Triggering runs (see Open decisions).

## Decisions

### D1. Admin token handling — in memory, typed per tab (recommended)

| Option                                                                | Verdict                                                                                                                    |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **A. Typed on the screen, held in memory (React state in `src/app`)** | **Recommended.** Nothing persists; reload or closing the tab forgets it; no backend change; trivial to delete for F01.     |
| B. `sessionStorage`                                                   | Rejected. Survives reloads but is readable by any script on the origin, the same exposure that rules out `localStorage`.   |
| C. `VITE_ADMIN_API_TOKEN` / constant in code                          | Rejected. Every `VITE_*` value is embedded in the public bundle (AGENTS.md); anyone could read the token.                  |
| D. Nginx or dev proxy injects the header                              | Rejected. Anyone who can load the site becomes admin, and privileged behavior moves into this repository's delivery layer. |
| E. Backend exchanges the token for an `HttpOnly` cookie               | Best long-term shape, but needs a backend endpoint and CSRF handling — that is F01, out of scope.                          |

Shape of option A (approved; recorded in ADR-0004):

- `src/app/routes/sync-runs-page.tsx` keeps `token: string | null` and
  `rejected: boolean` in React state. Leaving the screen or reloading forgets
  the token. Nothing writes it to any browser store, URL, console, or error
  report, and no test snapshot contains it.
- The page builds the admin `ApiClient` with
  `createBrowserApiClient({ getAuthHeaders })`, memoized on the token, where
  `getAuthHeaders` returns the Bearer header. The open status indicator keeps
  using the plain client from context, so the token never reaches
  `/sync/status`.
- The feature screen receives `client` (null while there is no token),
  `onSubmitToken`, `onTokenRejected`, and `tokenRejected`; it does not know
  where the token is kept. A `401` is detected from the `ApiError` status, so
  `onUnauthorized` is not needed.
- Password input with `autocomplete="off"`; the token is never rendered back.

Rejected alternative inside A: keeping the token in the feature — the F01
replacement would then need to edit `erp-sync`; composition in `src/app` keeps
the provisional part in one place.

### D2. Runs schema and query

`types/sync-run.ts`: strict enums for `kind` and `result` (`result` nullable),
`startedAt` with `z.string().transform(parseAbsolute)` (a string without `Z` or
a numeric offset fails validation), `finishedAt` nullable likewise, non-negative integers for record counts,
`errorDetail: z.string().nullable()`. Unknown enum → `ApiContractError`.

`syncRunsQueryOptions(client)`: key `["erp-sync", "runs"]`, `retry: false` (the
screen offers a manual retry and a rejected token must not be re-sent). The
token is a secret and not a response input, so it stays out of the key (query
keys show in devtools). Instead the screen calls
`queryClient.removeQueries({ queryKey: ["erp-sync", "runs"] })` before a token
is submitted and when a `401` arrives, so rows fetched with one token are never
shown under another. `errorDetail` is rendered as a React text node (never as
HTML) after truncation to 200 characters.

### D3. Labels as pure maps

`lib/sync-run-labels.ts` maps `kind` and `result` to the spec strings; the
`RATE_LIMITED` label carries no duration (the backend behavior around 60 s is
not part of the contract and may change).

### D4. Refresh

The table loads on token submit and on `Tentar novamente`. While any run has
`result: null`, refetch every 10 s; otherwise no polling (approved).

## Known limitation

The runs query key (`["erp-sync", "runs"]`) does not include a credential or a
session counter, by choice: the token is a secret and keys show in devtools.
Rows fetched with one token are kept from showing under another only by
`removeQueries` on submit and on `401`, and by `gcTime: 0` once the screen
unmounts. If F01 introduces sessions, the key should be revisited so the
session identity (never the token itself) is part of it.

## Risks / Trade-offs

- [Token visible to scripts while the tab is open] → Same-origin scripts could
  read memory too; mitigated by no third-party scripts and no persistence;
  accepted as provisional until F01, recorded in an ADR.
- [Backend CORS must allow `Authorization` from the web origin] → Coordinate
  with backend PR `S1-03-erp-sync`; e2e stubs the endpoint so CI does not depend
  on it.
- [Contract not merged] → Strict schema makes a drift visible as an error state
  instead of wrong labels.
- [Anyone can open `/sincronizacao`] → The screen shows nothing without a
  valid token; the backend is the authority.

## Migration Plan

Additive. When F01 lands: delete the token state in `src/app/routes/sync-runs-page.tsx` and the token field,
and let the auth module supply `getAuthHeaders`. Rollback is reverting the
change.

## Resolved decisions

Approved by the requester: token option A; "Sincronizar agora" stays out of this
slice; `PARTIAL` → `Parcial`; the `FAILED` label promises a retry (the backend
retries every 30 minutes); `errorDetail` shown as plain, truncated text (200
characters is the limit chosen here — adjust if the requester wants another);
route `/sincronizacao` and the `Tipo` labels as proposed; 10-second refresh only
while a run is in progress.
