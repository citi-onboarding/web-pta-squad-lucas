---
change_id: redesign-auth-sign-in-experience
date: 2026-11-30
status: in-progress
owners: [joao]
tags: [web, auth, sign-in, 3d, sprint-1]
related_adrs: [ADR-0005]
openspec_change: openspec/changes/redesign-auth-sign-in-experience/
---

# Redesigned sign-in with the DistriLux 3D connection scene

## Objective

Replace the plain F01 sign-in form with the approved DistriLux prototype: a light form next to a real-time 3D scene in which the plug connects to the socket when the server accepts the credentials. Session, identity, route and sign-out rules stay those of `auth` and ADR-0001.

## Change made

- Form: prototype copy and states, its own validation, show and hide password, Caps Lock hint, local Geist font. `SignInScreen` receives `authenticate` instead of an API client.
- Scene: new runtime dependency `three@0.187.0`, loaded after the first paint into its own chunk, over a static SVG that also serves as the fallback.
- Motion: real-time introduction, floating, mouse parallax, cable springs and discharges; suspended out of view or with the tab hidden.
- Connection: a clock outside the render loop times the contact (350 ms) and the reveal (420 ms), so the destination does not depend on frames being drawn.
- Transition: a cover above the router (flash or plain) stays until the destination's identity check is answered, for at most 1,000 ms after the reveal.
- Return from "Sair": a one-shot marker makes the scene start connected and pull back, with no canvas crossfade.
- Reduced motion: no connection sequence; the scene is drawn only when its content changes and follows preference changes at once.
- The light page background of the whole portal is now `#F4F6FA`.

## Resulting behavior

- The form is usable before the scene is ready, and signing in works with no 3D support, a failed chunk or a lost context.
- With the scene ready and in view, accepted credentials play the plug-in and a flash; otherwise the destination is placed under a plain cover.
- No internal content is shown before the identity is confirmed. If the check outlasts the cover, the page stays empty, with no loading indicator.
- After "Sair" the sign-in screen has empty fields and the plug pulls back. A reload, an ended session or password creation show the introduction.
- With reduced motion the opaque cover appears at the acceptance, so the plugged-in plug is not seen.

### Accepted deviations (João, 2026-11-30)

- The entrance and the failure message do not fade text in, to keep its contrast.
- The reducer has no `connecting`, `connected` or `resetting` phase.
- The render loop is not stopped 1,250 ms after the acceptance; the screen leaves at the reveal.
- The return from "Sair" has no canvas crossfade. While the scene loads, the static image still shows the plug apart.
- Internal pages do not get the prototype's 10 px rise.
- Under a dark color scheme the flash still ends light and fades into the dark page.

## Impact

- API: no contract change; the same authentication endpoints are consumed.
- Routing: `src/app` now owns a transition layer; the identity guard and the sign-in route report to it. Routes rendered without the provider have no transition.
- Security: identity handling follows ADR-0001. No credential or simulated authentication is in the bundle.
- Bundle: `three` is outside the entry chunk. The scene chunk is about 602 kB (153 kB gzip) and Vite warns that it is over 500 kB. The entry chunk is about 486 kB (149 kB gzip), with the merged contract list page.
- Delivery: `Dockerfile`, Nginx configuration and the health file are unchanged.
- Archive order: this change can only be archived after `s1-04-web-authentication` (design D13).

## Validations executed

All run on 2026-11-30 with pnpm 12.5.1. Each commit of the last two stages passed `format:check`, `verify`, `build`, strict validation of this change and `test:e2e` on an isolated copy of its tree. The counts below are from the tree that merges `origin/develop` at `578c57d` (contract list page, #13), merged without conflicts; everything under "Real local backend" and "Visual and browser evidence" was recorded before that merge.

- `pnpm format:check` → exit 0.
- `pnpm verify` (typecheck, lint, tests, strict OpenSpec validation, skills check) → exit 0.
- `pnpm test:coverage` → 53 files and 413 tests passed. Whole project: 58.01% statements, 82.14% branches, 74.49% functions, 58.41% lines.
- `pnpm build` → exit 0.
- `pnpm test:e2e` → 72 passed. These tests use a simulated API and software WebGL.
- `pnpm exec openspec validate redesign-auth-sign-in-experience --strict` → valid.
- Docker image: not built, because static delivery did not change.
- `/contratos` after the merge, with a simulated API at 1440 and 390 px: light page background, no horizontal page scroll and no accessibility violations.

### Real local backend

Web production build and the backend of `origin/develop` (`14691cf`), run from a temporary copy with a new disposable PostgreSQL 17 database, migrations and seed applied only to it, and ERP synchronization off. No request was intercepted. Chromium, headless, on an Intel GPU, `localhost` over HTTP.

- Anonymous visit: `me` answered `401`. Wrong password: `login` answered `401`, the password was cleared, with no cover.
- Accepted sign-in: `login` `200`, then `me` `200`, flash, destination "Painel do comercial". The `__Host-session` cookie was `HttpOnly`, `Secure`, `SameSite=Strict`, with no expiry; scripts saw no cookie and web storage stayed empty.
- Reload kept the session. "Sair": `logout` `204`, cookie removed, plain cover, return entry, empty fields. Going back stayed on sign-in after `me` `401`.
- Session deleted on the server only, in the disposable database, with the cookie kept: the next navigation got `me` `401` and showed sign-in with no return entry and no cover.
- **Timing differs from the nominal values.** After the login response, the flash appeared at about 356 ms, but the destination at 522–531 ms (nominal 420) and the end of the fade at about 950 ms (nominal 750). Observed in two runs on one machine, through DOM mutations; the cause was not investigated. The automated timing tests use a fake clock and do not detect this.

### Visual and browser evidence

Kept outside the repository; Chromium with software WebGL and a simulated API.

- Flash against reference capture 07: mean pixel difference 0.24, maximum 1.
- Pull-back 375 ms after it starts against the r149 prototype: same composition, mean difference 6.22. The plug and the amber lines differ slightly; the plug position was not investigated.
- 390 × 844 against capture 09: mean difference 7.46, with the expected absence of the recovery and test access links and a darker placeholder.
- Reduced motion and static fallback screenshots were recorded.
- Real scene on a temporary instrumented build: after "Sair" it starts connected, passes through intermediate positions and ends apart; with reduced motion it draws one picture, apart.
- Five sign-in and sign-out cycles left no stage listener, observer, live WebGL context, canvas or frame request. Each released context kept 4 textures and 1 program without a delete call, as before the connection stages.
- Earlier stages were compared with captures 01 to 06; the cable curvature of capture 05 differs and was not explained.

### Not verified

- Fluidity and GPU cost in a visible window on a desktop GPU, and anything on a phone (task 6.5, still open).
- Browsers other than Chromium, HTTPS and deployed domains.

## Related artifacts

- Proposal: `openspec/changes/redesign-auth-sign-in-experience/proposal.md`
- Task: `openspec/changes/redesign-auth-sign-in-experience/task.md`
- Design: `openspec/changes/redesign-auth-sign-in-experience/design.md`
- Spec: `openspec/changes/redesign-auth-sign-in-experience/specs/auth/spec.md`
- Tasks: `openspec/changes/redesign-auth-sign-in-experience/tasks.md`
- ADRs: [ADR-0005](../adr/0005-sign-in-transition-above-the-router.md), `proposed`; [ADR-0001](../adr/0001-web-session-identity-and-route-protection.md), unchanged.

ADR decision: **required** (design D14): holding the reveal across routes and adding a runtime 3D dependency are cross-cutting.

## Usage

Open the portal and sign in with a registered email and password. "Sair" returns to the sign-in screen.

## Implementation notes

- Coverage of `src/features/auth/scene/` is low in Vitest, 7.14% of lines, because jsdom has no WebGL. `connection.ts` is covered by pure tests (86.04% of lines); `create-scene.ts`, `motion.ts`, `camera.ts` and `arcs.ts` are at 0% there. Browser tests and the evidence above observe the real scene only from outside or in a temporary instrumented build; the flash origin and the fade curves have no automated test.
- Slow rendering delays the transition. Releasing the scene waits for queued frames: in software rendering the route took 2.5 to 6.3 s more, against 13 to 30 ms more on an Intel GPU with a simulated API. The contact sprite also compiles at the contact (about 19 ms on that GPU, 445 ms in software). Not handled; measure on a phone before deferring the release.
- The browser test "Escape does not close the dialog…" in `e2e/review-fixes.spec.ts`, unrelated to this change, has failed intermittently.
- In an earlier stage, 16 `erp-sync` tests unrelated to this change failed with `TZ=UTC`; not rerun here. The test configuration uses `America/Maceio` by default.
- Pending refactor, skipped because of the deadline (task 6.3): an explicit clear for the scene arcs, an explicit "introduction already done" option instead of the 10 s offset, and renaming `isRevealed` to `isAwaitingPage`.
- Not archived. Before archiving, `s1-04-web-authentication` must be archived and the base of the modified requirements checked again, with explicit confirmation immediately before the move.
