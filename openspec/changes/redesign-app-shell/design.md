## Context

`src/app/layout` owns the frame. The frame is remounted on every page, because the route guard renders nothing until the identity check answers (ADR-0001, `add-internal-frame` E1). The redesign is already implemented in the working tree of `chore/app-shell-redesign` (base `590e7bb`) and approved visually by João on 2026-12-06; this change formalizes it and drives the Red, Green and Refactor cycle that proves it. The seven sibling changes `redesign-*` reuse the frame, the tokens and the shared components specified or introduced here.

## Goals / Non-Goals

**Goals:** the behaviour in the delta spec, keeping the identity guard, the sign-in transition (ADR-0005) and every role rule unchanged.

**Non-Goals:** page contents (sibling changes), the sign-in screen, other whole-page states, a global typeface or type scale, any backend change.

## Decisions

### D1. Menu state in browser storage

The collapsed choice is read from `localStorage` (`distrilux.menu-collapsed`) when the frame mounts; access errors are ignored. Rejected: a provider above the router (survives navigation but not reload); server state (needs an API change).

### D2. The workspace scrolls, not the window

Above 860 px the frame is one screen tall and the surface scrolls, so margins and corners stay visible. Rejected: window scroll (the rounded edge leaves the screen).

### D3. Collapsed look by CSS, own tooltip

Labels are hidden visually, not removed, so accessible names stay. The brand symbol is the existing wordmark clipped to its first letter; `BrandMark` is not changed. A small tooltip positioned against the window, so the menu's overflow does not clip it. Rejected: a tooltip library (new dependency); `title` (slow, not shown on keyboard focus).

### D4. Header holds only the status

`AppShell` takes a `status` slot instead of the old `banner`; every route that renders the frame passes the ERP badge, the dashboard included. The breadcrumb and the dashboard's own status were removed by João during the preview. Rejected: a page title in the header (duplicates the page heading).

### D5. Dark appearance with tokens scoped to the frame (ADR planned)

Colours are semantic tokens in `globals.css` (`@theme`, not `inline`, so the variables can be redefined at runtime): `surface-card`, `surface-page`, `action`, `bar`, `metric-icon`, text and border tokens. The dark values are redefined only under `:root[data-theme="dark"] .shell`, so the sign-in screen, the password creation screen and `StatePage`, which render outside `.shell`, stay light by construction. `bg-white` became `bg-surface-card` across the code; amber notices are redefined for the dark appearance. A synchronous script in `index.html` sets `data-theme` from `localStorage` (`distrilux.theme`) before the first paint, and `useTheme` only follows that attribute; a short `theme-switching` class eases surfaces during the switch. "Meus pedidos" (S2-09) receives only the token replacements it needs to pass the contrast scan in dark; its look is not redesigned. Rejected: `prefers-color-scheme` (the portal must stay light unless the user chooses, `Light portal`); a theme provider in React (flash before hydration); Tailwind `dark:` variants on every element (unscoped, would also darken the sign-in screen).

### D5a. One hover token for the whole portal

The pointer highlight is the token `--color-surface-hover`: `#fffaee` (very light yellow) in the light appearance and `#2e3445` in the dark one, approved by João in the revised dashboard preview (2026-12-06) and applied to every `hover:bg-surface-hover` in the app. `MetricGroup` (`src/shared/components`) has no hover at all, because its indicators do nothing when clicked (João, 2026-12-06); clickable cells such as the dashboard pending items keep the token. This settles the pending item that `redesign-commercial-dashboard` left for the coordination: the frame and theme spec owns the token, and page changes only rely on it. The values are recorded here, not in the spec, which states the shared highlight and its contrast. Rejected: a navy-derived hover (`#E8EEF7`, the earlier preview), replaced by João; a hover per page.

### D6. Global page transition by wrapping `router.navigate` (ADR planned)

`router.tsx` replaces `router.navigate` with a wrapper that resolves the target against the current address and, for a move between two different paths of the frame, calls `startPageTransition`, which opens `document.startViewTransition` and keeps its update promise pending until the next `AppShell` calls `pageReady()` on mount, or 1.5 s pass. Moves to or from `/`, `/entrar` and `/criar-senha`, same-path moves (the `?q=` search), `replace` and history steps go through unchanged. This covers `NavLink`, `Link` and `navigate()` because all of them reach `router.navigate`. The guard still renders nothing until its check answers (ADR-0001); the browser simply keeps the old picture during that time. Rejected: a transition per link (`viewTransition` prop) — misses buttons and programmatic moves; keeping the old frame mounted across routes — changes the guard of ADR-0001.

### D7. Energized entrance from the transition controller

`reveal()` of the connection transition controller (ADR-0005) records the moment of a successful sign-in; `isEntryPending()` is true for 10 s and `consumeEntry()` clears it. `AppShell` reads it once on mount, sets `data-energize` and draws the SVG line for 1000 ms, then removes both. Reduced motion is checked on mount. Local and reversible: no ADR. Rejected: a router state flag (lost on the redirect to the role destination); `sessionStorage` (would energize a reload).

### D8. Session failure on a shared whole-page screen

`StatePage` (`src/shared/components`) draws the navy frame, the logo given by the caller and a card with title, text and an action; the arrows of the action turn while the action is pending and stop at the end of a turn. `IdentityFailure` uses it with the fixed text approved by João and no reason; `useRetainedFailure` keeps the last failure on screen while `refetch` runs, so the screen does not blank or jump. Only the session failure uses `StatePage` now. Rejected: keeping the reason (`getFailureReason`), João's decision of 2026-12-06; the `429` text stays out of scope.

### D9. Delta against unarchived bases

`openspec/specs/auth` does not exist. The MODIFIED blocks copy the full requirements of `add-internal-frame` ("Internal page frame", "Working features inside the frame", "Light portal") and `s1-04-web-authentication` ("Failure messages") with identical headers and every scenario name of the base (new scenarios added, none dropped), the same mechanism as `redesign-auth-sign-in-experience` D13. `openspec validate --strict` does not check MODIFIED headers against a base, so the archive order is a hard dependency: `s1-04-web-authentication`, `s1-04-web-user-administration`, `add-internal-frame`, `redesign-auth-sign-in-experience`, then this change. Consolidation re-checks the merged spec in a scratch copy of `openspec/` before archiving. Rejected: editing the unarchived deltas (rewrites approved history); ADDED-only requirements (the merged spec would keep the reason on the failure screen and the separate status strip).

### D10. ADRs

Two decisions of this change are cross-cutting and will get ADRs in Consolidation (`citi-close-change`), numbered at that moment against open PRs and referencing ADR-0001 and ADR-0005 without editing them:

- dark appearance with tokens scoped to the frame and the theme set before the first paint (D5), expected 0007;
- global page transition by wrapping `router.navigate` (D6), expected 0008.

The `pdfjs-dist` ADR (expected 0006) belongs to `redesign-document-triage`. No ADR is created now.

## Risks / Trade-offs

- [`router.navigate` is not public API for replacement] → covered by a test of the wrapper with every kind of move; a React Router upgrade must keep it green.
- [A transition can hold the old picture up to 1.5 s on a slow identity check] → the limit is part of the spec and tested with fake timers.
- [Scoped tokens leave unconverted colours light in dark] → the dark axe scan of every page at 1280 and 390 px is in the e2e.
- [Fixed session failure text hides a rate limit] → accepted by João; the reason can return in a later change.
- [Energized line only seen in motion] → covered by unit tests of the state and an e2e capture; reduced motion has no animation.

## Migration Plan

No data migration. Users without a stored theme start light. Rollback is reverting the merge; a stored `distrilux.theme` is then ignored.
