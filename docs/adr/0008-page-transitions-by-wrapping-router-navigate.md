---
title: ADR-0008
status: proposed
date: 2026-12-07
owners: [João]
tags: [web, routing, motion, redesign]
supersedes: null
superseded_by: null
---

# 0008: Cross-fade between internal pages by wrapping `router.navigate` in a view transition

## Context

Every internal page has its own identity guard, which renders nothing until the server confirms the session (ADR-0001). The frame is therefore mounted again on each move between pages, and the person sees a blank workspace for the duration of the check. The redesign approved by João on 2026-12-06 asks for moves that keep the previous page on screen and cross-fade to the next one.

Moves reach the router in three ways: `NavLink` and `Link` in the menu and pages, buttons that call `navigate()`, and redirects. A solution that covers only some of them would leave blank screens on the others. The sign-in reveal of ADR-0005 already owns the moves to and from the sign-in and password screens.

## Decision

**Scope of approval.** João approved this for the change `redesign-app-shell` (design D6). The squad has not reviewed it, so this ADR stays `proposed` until accepted under `docs/adr/README.md`.

- `src/app/router.tsx` replaces `router.navigate` with a wrapper. Every way of moving reaches it, because `NavLink`, `Link` and `navigate()` all call `router.navigate`.
- For a move between two different paths of the frame, the wrapper calls `startPageTransition` (`src/app/layout/page-transition.ts`). It opens `document.startViewTransition` and keeps its update pending until the next `AppShell` calls `pageReady()` on mount, or until 1,500 ms have passed.
- These moves go through unchanged: to or from `/`, `/entrar` and `/criar-senha` (owned by ADR-0005), moves within the same path (the `?q=` search), `replace` moves, browser history steps, and browsers without view transitions or with reduced motion.
- The identity guard of ADR-0001 is unchanged. Each page still waits for its own check; the browser only keeps the previous picture on screen during that time. No content of the next page is shown before its check answers.

## Consequences

### Positive

- No blank workspace between internal pages, for links, buttons and programmatic moves alike.
- The route protection of ADR-0001 and the sign-in reveal of ADR-0005 keep their rules.
- The 1,500 ms limit bounds the frozen picture if a page never mounts its frame, for example on an error page.

### Negative

- Navigation behaviour depends on a wrapper around a router method. A router upgrade that changes `router.navigate` or bypasses it must be checked against this wrapper and its tests.
- While a transition is pending, the old page is a picture: clicks during at most 1,500 ms do not reach it.
- Every frame page must call `pageReady()` through `AppShell`. A page that renders outside `AppShell` inside the frame would always wait for the limit.

## Alternatives considered

### A transition per link (`viewTransition` prop of React Router)

Rejected: it covers only links that opt in, and misses buttons and programmatic moves.

### Keep the old frame mounted across routes

Rejected: it changes the guard of ADR-0001, because content would stay visible across a move before the next identity check answers.

## References

- OpenSpec change `redesign-app-shell` (design D6 and D10; requirement on the page transition)
- `docs/changes/redesign-app-shell.md`
- ADR-0001 (route protection, unchanged) and ADR-0005 (sign-in transitions, unchanged)
