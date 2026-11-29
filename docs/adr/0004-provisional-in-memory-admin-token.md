---
title: ADR-0004
status: superseded
date: 2026-11-27
owners: []
tags: [erp-sync, security, authentication]
supersedes: null
superseded_by: ADR-0001
---

# 0004: Hold the provisional admin token in memory only

> **Superseded (2026-11-29):** the backend stopped accepting `ADMIN_API_TOKEN` when F01 was merged, and the screen now uses the session described in ADR-0001. This record is kept for history.

## Context

`GET /api/v1/sync/runs` requires `Authorization: Bearer <ADMIN_API_TOKEN>`. Login (F01) does not exist yet, so the administrator screen needs a provisional way to obtain the token. This repository builds a public browser bundle: every `VITE_*` value is public and secrets must not be stored here.

Change: `openspec/changes/add-erp-sync-runs-admin/`.

## Decision

- The administrator types the token into a password field on the screen. It is kept only in React state in `src/app` and is forgotten on reload or when the screen is left.
- The token is never written to `localStorage`, `sessionStorage`, cookies, IndexedDB, the URL, logs, error reports, query keys, or test snapshots.
- It is sent only as a `Bearer` header, through `getAuthHeaders` on a dedicated `ApiClient` built in `src/app`; the open status requests use the plain client.
- A `401` discards the token and asks for it again.
- When F01 lands, this mechanism is removed and the auth module supplies `getAuthHeaders`.

## Consequences

### Positive

- Nothing persists in the browser, so a stolen profile or an XSS read of storage finds no token.
- No backend change and no secret in the repository or bundle.
- The provisional part is contained in `src/app`, so F01 replaces it without editing the `erp-sync` feature.

### Negative

- The administrator retypes the token after every reload.
- While the tab is open, script running on the origin could still read the in-memory value; the app loads no third-party scripts, and this is accepted until F01.
- The backend must allow the `Authorization` header in CORS for the web origin.

## Alternatives considered

### `sessionStorage` or `localStorage`

Survives reloads but is readable by any script on the origin and persists the credential on disk. Rejected.

### A `VITE_*` variable or constant in code

Embedded in the public bundle; anyone could read the token. Rejected.

### Header injected by Nginx or a dev proxy

Anyone able to load the site would act as administrator, and privileged behavior would move into the static-delivery layer. Rejected.

### Backend exchanges the token for an `HttpOnly` cookie

The right long-term shape, but it needs a backend endpoint and CSRF handling, which belong to F01.

## References

- `openspec/changes/add-erp-sync-runs-admin/design.md` (D1)
- `AGENTS.md` — browser and security boundaries
