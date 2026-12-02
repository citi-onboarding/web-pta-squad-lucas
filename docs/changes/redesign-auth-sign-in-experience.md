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
- Scene: new runtime dependency `three@0.187.0`, loaded after the first paint into its own chunk. Only the stage background and the brand are shown while it loads; a static SVG is the fallback.
- Motion: real-time introduction, floating, mouse parallax, cable springs and discharges; suspended out of view or with the tab hidden. The yaw and pitch of the mouse parallax are twice the prototype's, ±6.65° and ±4.13° at the edges of the illustration.
- Connection: a clock outside the render loop times the contact (350 ms) and the reveal (420 ms), so the destination does not depend on frames being drawn.
- Visual polish (design D15): new socket and plug, rest pose with the pins aimed at the holes, detailed back wall, thicker curved cable, graphite nose, the DistriLux wordmark whose symbol is the D, and no footer. The mechanical contract is unchanged except the approved cable radius and nose color.
- Transitions (design D16): after "Sair" a dark cover waits for the painted picture, one scene is kept between visits of the sign-in screen, and the pull-back takes 1,000 ms. The sign-in flash is unchanged.
- Transition: a cover above the router (flash, plain or dark) stays until the destination's identity check is answered, for at most 1,000 ms after the reveal.
- Return from "Sair": a one-shot marker makes the scene, kept or new, appear connected and pull back, with no canvas crossfade.
- Reduced motion: no connection sequence; the scene is drawn only when its content changes and follows preference changes at once.
- The light page background of the whole portal is now `#F4F6FA`.

## Resulting behavior

- The form is usable before the scene is ready, and signing in works with no 3D support, a failed chunk or a lost context.
- With the scene ready and in view, accepted credentials play the plug-in and a flash; otherwise the destination is placed under a plain cover.
- No internal content is shown before the identity is confirmed. If the check outlasts the cover, the page stays empty, with no loading indicator.
- After "Sair" a dark cover hides the page, the sign-in screen has empty fields and the plug pulls back. A reload, an ended session or password creation show the introduction.
- With reduced motion the opaque cover appears at the acceptance, so the plugged-in plug is not seen.

### Accepted deviations (João, 2026-11-30)

- The entrance and the failure message do not fade text in, to keep its contrast.
- The reducer has no `connecting`, `connected` or `resetting` phase.
- The render loop is not stopped 1,250 ms after the acceptance; the screen leaves at the reveal, and the kept scene stops once off the document.
- The return from "Sair" has no canvas crossfade.
- One WebGL context stays allocated while the user works (ADR-0005). Its cost on phones is not measured.
- Internal pages do not get the prototype's 10 px rise.
- Under a dark color scheme the flash still ends light and fades into the dark page.
- The mouse parallax is twice the prototype's, chosen by João among 1x, 1.5x and 2x previews. With the pointer in the lower right corner the pins look almost touching the socket, and at the left corners the socket is seen more from the side.

## Impact

- API: no contract change; the same authentication endpoints are consumed.
- Routing: `src/app` now owns a transition layer; the identity guard and the sign-in route report to it. Routes rendered without the provider have no transition.
- Security: identity handling follows ADR-0001. No credential or simulated authentication is in the bundle.
- Bundle: `three` is outside the entry chunk. The scene chunk is about 602 kB (153 kB gzip) and Vite warns that it is over 500 kB. The entry chunk is about 486 kB (149 kB gzip), with the merged contract list page.
- Delivery: `Dockerfile`, Nginx configuration and the health file are unchanged.
- Archive order: this change can only be archived after `s1-04-web-authentication` (design D13).

## Validations executed

### Final visual and transitions

Run on 2026-11-30 on an isolated copy of the tree of commit `e369ba2` (tasks 9.6 and 10.5): `format:check`, `verify`, `test:coverage` (57 files, 450 tests; 68.48% lines), `build` (`three` outside the entry chunk), strict validation of this change and `test:e2e` (74 passed, simulated API, software WebGL), all with exit 0. The intermediate commits of this stage were checked with the affected tests only, not with the full gates. Tests were written and seen failing before each part of the code (25 unit and 3 browser failures for the transitions).

With reduced motion, whose still picture is deterministic, the illustration of the real build and of the approved local preview differ by a mean of 0.18 of 255 at 1440 × 900 and 0.13 at 390 × 844. The aim of the pins and the mechanical contract are covered by automated tests. The clearance and release measurements of earlier stages were not repeated, and no capture of the parallax corners or the connected pose was taken for this stage. The sections below record the earlier stages; their timing and release measurements predate the kept scene, which is no longer disposed at the reveal, and the transitions were not measured again.

### Earlier stages

All run on 2026-11-30 with pnpm 12.5.1. Each commit of the last two stages passed `format:check`, `verify`, `build`, strict validation of this change and `test:e2e` on an isolated copy of its tree. The counts below are from the tree with the stronger parallax, after `origin/develop` at `578c57d` (contract list page, #13) was merged without conflicts. "Real local backend" and "Visual and browser evidence" were recorded before that merge and with the prototype's parallax, except where they say otherwise.

- `pnpm format:check` → exit 0.
- `pnpm verify` (typecheck, lint, tests, strict OpenSpec validation, skills check) → exit 0.
- `pnpm test:coverage` → 54 files and 424 tests passed. Whole project: 59.61% statements, 83.33% branches, 75.7% functions, 60.07% lines.
- `pnpm build` → exit 0.
- `pnpm test:e2e` → 73 passed, including the reduced motion tests. These tests use a simulated API and software WebGL.
- `pnpm exec openspec validate redesign-auth-sign-in-experience --strict` → valid.
- Docker image: not built, because static delivery did not change.
- Parallax on the real build, headless Intel GPU, simulated API: with the pointer 1 px inside each corner at 1440 × 900, 1000 × 700, 900 × 900 and 800 × 900, the view turned 6.62 to 6.63° sideways and 4.10 to 4.12° up or down. In the captures no part of the plug or socket was cut or reached the brand, and no scenery edge showed. Not tried on a phone, which has no mouse.
- `/contratos` after the merge, with a simulated API at 1440 and 390 px: light page background, no horizontal page scroll and no accessibility violations.

### Real local backend

Web production build and the backend of `origin/develop` (`14691cf`), run from a temporary copy with a new disposable PostgreSQL 17 database, migrations and seed applied only to it, and ERP synchronization off. No request was intercepted. Chromium, headless, on an Intel GPU, `localhost` over HTTP.

- Anonymous visit: `me` answered `401`. Wrong password: `login` answered `401`, the password was cleared, with no cover.
- Accepted sign-in: `login` `200`, then `me` `200`, flash, destination "Painel do comercial". The `__Host-session` cookie was `HttpOnly`, `Secure`, `SameSite=Strict`, with no expiry; scripts saw no cookie and web storage stayed empty.
- Reload kept the session. "Sair": `logout` `204`, cookie removed, plain cover, return entry, empty fields. Going back stayed on sign-in after `me` `401`.
- Session deleted on the server only, in the disposable database, with the cookie kept: the next navigation got `me` `401` and showed sign-in with no return entry and no cover.
- **Timing, corrected reading.** The first two runs showed content under the destination URL at 522–531 ms and the cover removed at about 950 ms. The 522–531 ms was not the placement of the destination at 420 ms: the first record the check made under that URL was the confirmed content, after `GET /me`.

### Transition timing

Accepted as a limitation for now (João, 2026-11-30). Times are from the acceptance, on one machine, with headless Chromium on an Intel GPU. The automated timing tests use a fake clock and do not detect any of this.

Measured:

- The same check, repeated six times on the production build without instrumentation: content at 488–543 ms and cover removed at 885–935 ms.
- Medians of 10 interleaved runs on a temporary instrumented copy, against the real local backend (`origin/develop` at `5fbe2df`, new disposable database): reveal timer at 420.7 ms; cancelling and writing the identity 0.9 ms more; route changed at 450 ms; identity request sent at 462 ms; `GET /me` took 11.7 ms; content at 483 ms; fade started at 503 ms and lasted 330.6 ms; cover removed at 834 ms.
- Releasing the scene runs during the unmount, before the navigation. Its forced context loss took 15 ms (maximum 53 ms), and 24.5 ms with a simulated API; releasing the other resources took about 3 ms.
- A/B on the instrumented copy: without the forced loss, or with it deferred by 1.5 s, the route changed at 434–436 ms instead of 450 ms (simulated API: 435–437 instead of 466). With the flash not painted, the call took 7 ms (simulated: 9 ms), so its duration depends on pending graphics work. The cover was removed at 821–829 ms instead of 834 ms (simulated: 824–825 instead of 833), a difference within the spread between runs.
- The first frame after the contact timer came a median 37–45 ms later across the variants with the real backend. Compiling the contact sprite in advance, tried with the simulated API only, cut the script time of the scene frame from about 23 to 11 ms.

Estimated:

- The design allows waiting for `GET /me`, within the 1,000 ms limit, and one frame before the fade. Of the 84 ms measured beyond the nominal 750 ms, about 55 ms are the application's own cost: until the route changes, then mounting, rendering and starting the fade.
- Because that first frame is late, the flash probably does not cover the screen yet at 420 ms. No frame was captured to confirm it.

Not proven:

- Why the first two runs removed the cover at 947 and 951 ms, slightly above the later range, or what causes the spread between runs.
- That the forced context loss explains the whole delay: removing it did not bring the end near 750 ms.
- That compiling the sprite in advance makes the flash start earlier.
- Anything in a visible window, on a phone or on a weak GPU.

### Visual and browser evidence

Kept outside the repository; Chromium with software WebGL and a simulated API.

- Flash against reference capture 07: mean pixel difference 0.24, maximum 1.
- Pull-back 375 ms after it starts against the r149 prototype: same composition, mean difference 6.22. The plug and the amber lines differ slightly; the plug position was not investigated.
- 390 × 844 against capture 09: mean difference 7.46, with the expected absence of the recovery and test access links and a darker placeholder.
- Reduced motion and static fallback screenshots were recorded.
- Real scene on a temporary instrumented build: after "Sair" it starts connected, passes through intermediate positions and ends apart; with reduced motion it draws one picture, apart.
- Five sign-in and sign-out cycles left no stage listener, observer, live WebGL context, canvas or frame request. Each released context kept 4 textures and 1 program without a delete call, as before the connection stages.
- Earlier stages were compared with captures 01 to 06; the cable curvature of capture 05 differs and was not explained.

### Pull request review fix (2026-12-02)

- A failure while building the 3D scene after the renderer exists now releases the WebGL context before the static image takes over. `src/features/auth/__tests__/create-scene-failure.test.ts` failed before the fix (the renderer was released 0 times) and passes after it.

- Rejected credentials show the exact PRD text "E-mail ou senha incorretos" again, as in `s1-04-web-authentication` and the manager app. Five unit tests failed with the prototype's longer message before the fix. After it, `pnpm test` passed 463 of 464 (the failure is an empty, untracked skills folder on that workstation) and `pnpm exec playwright test e2e/auth.spec.ts e2e/sign-in-reveal.spec.ts` passed 32 tests.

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

- Coverage of `src/features/auth/scene/` is low in Vitest, 10.9% of lines, because jsdom has no WebGL. Pure tests cover `connection.ts` (86.04% of lines) and the camera pose and parallax in `camera.ts` (73.17%); `create-scene.ts`, `motion.ts` and `arcs.ts` are at 0% there. Browser tests and the evidence above observe the real scene only from outside or in a temporary instrumented build; the flash origin and the fade curves have no automated test.
- Slow rendering delays the transition. Releasing the scene waits for queued frames. In an earlier measurement with a simulated API, the route took 2.5 to 6.3 s more in software rendering and 13 to 30 ms more on an Intel GPU; the later measurement above found it 30 ms (real backend) and 46 ms (simulated) after the nominal 420 ms. The contact sprite also compiles at the contact (about 19 ms on that GPU, 445 ms in software). Not handled: check the flash and any stall on a phone (task 6.5) before deferring the release.
- The browser test "Escape does not close the dialog…" in `e2e/review-fixes.spec.ts`, unrelated to this change, has failed intermittently.
- In an earlier stage, 16 `erp-sync` tests unrelated to this change failed with `TZ=UTC`; not rerun here. The test configuration uses `America/Maceio` by default.
- The optional refactor of the visual polish and of the transitions was waived with João's authorization, as was the pause between TDD phases (tasks 9 and 10).
- Pending refactor, skipped because of the deadline (task 6.3): an explicit clear for the scene arcs, an explicit "introduction already done" option instead of the 10 s offset, and renaming `isRevealed` to `isAwaitingPage`.
- Not archived. Before archiving, `s1-04-web-authentication` must be archived and the base of the modified requirements checked again, with explicit confirmation immediately before the move.
