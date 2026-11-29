---
title: ADR-0003
status: proposed
date: 2026-11-27
owners: []
tags: [erp-sync, architecture, api-client]
supersedes: null
superseded_by: null
---

# 0003: Place the ERP sync badge in its feature and provide the API client through context

## Context

Task 3 (F02 part 3) names `src/shared/components/last-sync-badge.tsx` for the "last synced" badge shown on every screen. `docs/architecture.md` says `src/shared` is domain-independent and must not import features, and the badge is ERP-specific and reads the `erp-sync` status query. The repository also has no application shell and no way to hand an `ApiClient` to features: nothing instantiates the browser client, and features must not depend on a global transport singleton.

Change: `openspec/changes/add-erp-sync-status-badge/`.

## Decision

- The badge lives at `src/features/erp-sync/components/last-sync-badge.tsx`. The file name from the task is kept; only the folder differs from the task text. `src/app` places it in a layout route that wraps every routed screen.
- `src/shared/lib/api/api-client-context.ts` exposes a React context and a `useApiClient` hook. `src/app/providers.tsx` creates one browser `ApiClient` and provides it. Query options keep receiving the client as an argument.
- Later features that need a differently configured client (for example, with `getAuthHeaders`) build it in `src/app` and pass it down; they do not read it from a global.

**Update (2026-11-29, integration with F01):** the context was removed. Like the other features, the badge and the runs screen receive the `ApiClient` as a prop, and `src/app` passes `getApiClient()` (credentials included), as ADR-0001 establishes. The placement decision above is unchanged.

## Consequences

### Positive

- The dependency direction `app → features → shared` stays intact and lint-enforced.
- Features stay testable with an injected client, as `gen:feature` scaffolds.

### Negative

- The path differs from the task text; anyone searching `shared/components` for the badge will not find it.
- One more provider in `src/app/providers.tsx`; tests that render features must wrap them with the client context (a shared test helper does this).

## Alternatives considered

### Presentational badge in `src/shared/components`

A shared component receiving a ready-made message, with a feature-side container doing the fetching. It honors the task path but puts ERP wording in `shared` and splits one small behavior across two layers.

### Module-level client singleton

Simplest to import, but features would depend on a global transport, which `docs/architecture.md` rules out and which makes tests harder to isolate.

## References

- `openspec/changes/add-erp-sync-status-badge/design.md` (D2, D4)
- `docs/architecture.md`
