## Context

See `proposal.md` and `task.md`. Behavior is in `specs/auth/spec.md`. Decisions D1 to D16 come from the local study "tela-login-3d-plano" (kept outside the repository, D16), approved by João on 2026-11-29. The prototype `distrilux-auth.html` (Three.js r149) is the source of truth for geometry, timeline, form states, lights and materials; its captures 01 to 07 and 09 are visual targets, capture 08 is not.

Current code that shapes the approach (checked on `origin/develop` `4088d93`):

- `SignInRoute` (`src/app/routes/sign-in-route.tsx`) renders `SignInScreen` and navigates as soon as the identity query holds a user (`if (user) <Navigate …/>`). Its `onSignedIn` cancels the identity query and writes the user right away.
- `RequireIdentity` refetches `me` on every mount (`refetchOnMount: "always"`, keyed per path) and renders `null` until `isFetchedAfterMount`. The destination is therefore blank for one identity round trip after sign-in.
- `AppProviders` renders only `QueryClientProvider` and `RouterProvider`. Tests do not use it: `renderAt` builds a memory router from `routes` inside a bare `QueryClientProvider`.
- Sign-out (`useSignOut`) clears identity; the guard of the current page then redirects to `/entrar` with `replace`. No navigation state tells the sign-in screen that the user just signed out. `useEndOpenSession` (password creation) reuses `useSignOut`.
- `main.tsx` renders under `StrictMode`. The query client has `refetchOnWindowFocus: false`.
- `globals.css` sets `--background: #ffffff` (light) and `#0a0a0a` (dark). There is no base `openspec/specs/auth`; the `auth` spec exists only as deltas of the unarchived changes `s1-04-web-authentication` and `s1-04-web-user-administration`.
- jsdom has no `WebGL2RenderingContext`; calling `canvas.getContext` there logs "Not implemented".

## Goals / Non-Goals

**Goals:** a faithful port of the prototype scene and timeline on top of the real sign-in; sign-in that never depends on the scene; a transition that never shows internal content before identity is confirmed; testable flow logic without WebGL.

**Non-Goals:** pixel equality with the r149 captures (the target is region color and composition, see D12); a reusable animation or 3D layer for other features; focus management after the reveal beyond today's behavior; animating internal pages themselves.

## Decisions

### D1. Plain Three.js behind a scene factory (approved D6)

`three@0.187.0` with ESM imports behind `createScene(stage, canvas, options)`, which returns a controller: `setBusy(on)`, `connect(startedAt)`, `contactPoint()`, `reset()`, `isDrawable()`, `dispose()`. The port follows the prototype module by module (`scene/`: constants, geometry, textures, materials, environment, plug, socket, architecture, lights, cable, arcs, camera, create-scene). Rejected: React Three Fiber (rewrite against the porting rule, pins React below 19.4), R3F with drei (more weight, little use).

### D2. Load after the first paint, static image first (approved D7)

`SceneStage` renders the prototype's static SVG at once and calls `import("../scene/create-scene")` in an effect after the first paint. It checks `typeof WebGL2RenderingContext !== "undefined"` and then `canvas.getContext("webgl2")` before creating the renderer; no WebGL1 fallback. A failed chunk, no WebGL2, or `webglcontextlost` keeps or restores the static SVG and disposes the scene (fixes F5). The canvas fades in over 0.9 s once ready. The loader is injected (`loadScene` prop with the real `import()` as default) so tests can pass a fake scene. Verify in `dist` that `three` is not in the entry chunk. Rejected: `React.lazy` (needs an error boundary, no gain for an imperative scene), `requestIdleCallback` delay.

As built: the support check runs before the chunk is requested, on a throwaway canvas whose context is released at once, because a context asked from the scene canvas would fix its attributes before the renderer sets them. Each scene gets its own canvas, since a released context cannot be reused. The load starts one task after the first animation frame.

### D3. Imperative controller in a ref; inputs stay uncontrolled (approved D8)

`SceneStage` is a sibling of the form, its creation effect has no changing dependencies, and it publishes the controller through a ref owned by `SignInScreen`. Re-renders caused by validation or failures do not reach the scene. Test: typing, a validation message and a rejected attempt call `loadScene`/the factory once. Rejected: external store, React context.

### D4. Pure flow reducer, corrected for remounting (approved D9)

The screen unmounts at the reveal and remounts after sign-out, so the prototype's single long-lived state machine does not hold. The reducer keeps the UI phase only; the user and server errors stay in TanStack Query.

| From        | Event                      | To                   |
| ----------- | -------------------------- | -------------------- |
| idle, error | submit with invalid fields | error (field + kind) |
| idle, error | submit with valid fields   | busy                 |
| busy        | authentication rejects     | error (kind)         |
| error       | edit a field               | idle                 |

Initial phase: `idle`. Accepted deviation (João, 2026-11-30): the approved flow had a `resetting` phase for the return from "Sair". The form behaves in it as in `idle`, so the reducer does not have it, and the pull-back lives in the scene only (D8). Anything outside the table is ignored, which is what blocks duplicate submissions. Side effects (scene calls, timers, focus) run in effects or handlers, never in the reducer, because `StrictMode` invokes reducers twice. Accepted deviation (João, 2026-11-30): the approved flow had separate `connecting` and `connected` phases after `busy`. As built in stage 4, `busy` also covers the connection, from an accepted authentication until the screen leaves at the reveal: it keeps the pending button and ignores submissions and edits, so there is no `connecting` phase and no phase change when the authentication resolves. Non-credential failures (`400`, `429`, connection, server) do not mark a field and keep the password; only `401` clears it (D2 of the study).

### D5. Connection clock outside the render loop (fixes F1, F3)

`lib/connection-timeline.ts` holds the pure times and easing (0, 100, 350, 420; 80 ms flash; 330 ms fade; 750 ms pull-back; prototype curves). A `connection-clock` schedules `contact` at 350 ms and `reveal` at 420 ms with `setTimeout` and `performance.now()`, injected for tests. The scene reads the same start time to pose the plug but only draws; if it stops drawing, the reveal still fires. At acceptance the screen takes the skip path (reveal at once, plain cover) when the scene is not ready, not drawable (fallback), out of view (`IntersectionObserver`) or the page is hidden, or when reduced motion is on (with the reduced-motion fade). A scene chunk that resolves after acceptance is discarded. Springs integrate in fixed sub-steps and floating, arcs and the contact sprite use elapsed time (F3).

Interfaces of stage 4. All times are milliseconds of real time.

- `connection-timeline`, pure and without `three`: `CONNECTION_MS` is `{ contact: 350, reveal: 420, flash: 80, fade: 330 }`; `connectionPoseAt(elapsedMs)` returns `{ blend, insertion, push }`, where `blend` is the share of the rest offsets that remains (eased out from 1 to 0 between 0 and 100 ms), `insertion` goes from `IDLE_X` (0) to `CONN_X` (1), eased in and out between 100 and 350 ms, and `push` is the camera approach, eased in and out between 80 and 380 ms; `contactSparkAt(msSinceContact)` returns `{ visible, scale, opacity }` for the prototype's contact sprite.
- `connection-clock`: `startConnectionClock({ onContact, onReveal }, clock)` returns `{ startedAt, cancel }`. `clock` is `{ now, setTimeout, clearTimeout }`, by default the browser's. `startedAt` is `now()` at the call; the two callbacks are scheduled from it with timers, each runs once, and `cancel` stops those that have not run. Leaving the screen cancels them.
- Screen and scene: at acceptance the screen starts the clock and calls `connect(startedAt)`, so both measure from the same instant. When the clock reaches the contact, the screen asks the scene for `contactPoint()`, the socket contact in viewport coordinates, and passes it to `onContact(point)`. This replaces the `onContact(listener)` of D1: a listener fed by the render loop would not fire for a scene that stopped drawing. A scene released before the contact gives no point, and `onReveal(user)` still runs. Rejected: contact reported by the first frame at or after 350 ms, as in the prototype.
- As built: `queries/use-connection` takes these decisions, `lib/watch-in-view` keeps the in-view report (an element counts as in view without the browser API or before its first report, and a missing `matchMedia` means no reduced motion preference), and the stage lets the screen discard a scene that is not ready. In the scene, `scene/connection` holds the timeline position, the contact glow and the energy, which approaches 1 at rate 14 from the nominal contact instant, so it and the sprite follow real time; `scene/motion` applies them with the motion at rest.
- Accepted deviation from the prototype (João, 2026-11-30): the render loop does not stop 1,250 ms after the acceptance. The screen leaves at the reveal, which releases the scene.
- Skip conditions are read once, at acceptance: no ready scene, `isDrawable()` false, the stage out of view as last reported by an `IntersectionObserver`, `document.hidden`, or a matching `prefers-reduced-motion: reduce` query. The skip path starts no clock and calls `onReveal` at once, without `onContact`.

### D6. `authenticate` injected; identity written at the reveal (approved D10, D11)

`SignInScreen` receives `authenticate: (credentials) => Promise<User>` instead of an `ApiClient`, plus `onContact(point)` and `onReveal(user)`. It still runs `useMutation` with `networkMode: "always"`, so "Entrando…", the mutation cache clearing on sign-out and offline behavior are unchanged. `SignInRoute` injects `authenticate = signIn(apiClient, …)` followed by `cancelQueries(me)` (ADR-0001), and on reveal cancels `me` again and then writes the user, which triggers today's `<Navigate>`. Simulated authentication exists only in tests (MSW) and captures (`page.route`); no credential reaches the bundle. Rejected: a dev-only simulated adapter, a `VITE_AUTH_MODE` flag.

### D7. Transition layer above the router (approved D11)

`src/app/connection-transition.tsx` provides a context and renders a fixed, `aria-hidden`, `pointer-events: none` cover as a sibling of `RouterProvider`, so it survives the sign-in screen unmounting. Modes:

- `flash(point)`: the prototype radial flash, scale .02 → 1 over 80 ms, ending in `#F4F6FA`.
- `cover`: a plain `#F4F6FA` layer at full opacity (skip path, reduced motion, sign-out).
- `release`: fade out 330 ms with `cubic-bezier(.2,.7,.2,1)`, or 400 ms `ease` with reduced motion, or 250 ms after sign-out.

The cover is released when the destination settles: `RequireIdentity` reports its first decision after mount (children, identity failure or redirect), and `SignInRoute` reports when it shows the form; the fade starts on the next animation frame. A hard limit starts the fade 1,000 ms after the reveal (P2, decided), and a cover that never received a reveal (screen left early) is released 1,000 ms after it appeared. `renderAt` in the test harness wraps routes in the same provider. Rejected: trusting the freshly signed-in user for this one entry (changes ADR-0001), starting the fade at 420 ms regardless (blank destination under the fade).

Correction to the study: in the prototype the dashboard (z-index 30) fades in over the flash (z-index 20) from 420 to 750 ms, so the visible reveal already ends at 750 ms and the flash's own fade to 790 ms is hidden. Here the layering is inverted, so the cover's fade is the reveal; it uses the dashboard's 330 ms curve starting at the reveal, which keeps D15 (end at 750 ms) without the 290 ms shortening. The prototype's 10 px rise of the dashboard is not reproduced, because internal pages are not animated (non-goal).

Decided by João on 2026-11-30:

- A sequence that started but has no contact point (scene lost before the contact) shows no flash; the plain cover appears at the reveal.
- With reduced motion, the opaque cover appears at the acceptance, so the plug is not seen plugged in; the spec no longer requires it. Rejected: fading the cover in over the sign-in screen, which delays the reveal.
- When the identity check outlasts the limit, the page stays empty, with no loading indicator, as today.

Interfaces of stages 5 and 6, which the tests observe:

- The cover is one element, `data-testid="connection-cover"`, with `aria-hidden="true"`, computed `pointer-events: none`, `data-kind` `flash` or `plain`, and `data-state` `covering` or `fading`. It is removed when its fade ends, timed by a timer rather than by an animation event. `AppProviders` renders the provider, and so does `renderAt`.
- `createScene(stage, canvas, options)` receives `{ startsConnected: true }` only for the return from "Sair" with motion allowed.
- `connection-timeline` adds `pullBackPoseAt(elapsedMs)`, with the shape of `connectionPoseAt`, from the connected pose at 0 to the rest pose at 750 ms (the prototype curves: insertion and push eased in and out over the whole time, the rest offsets returning over its last 60%).
- `scene/connection` takes `reset(atSeconds)`, which starts the pull-back at that scene time; `start` during it continues from the pose of that instant.

### D8. Sign-out entry marker

Only the menu's "Sair" (success or `401`) sets a one-shot `signedOut` marker in the transition context and shows the `cover`, before identity is cleared. `SignInRoute` reads it once in a state initializer and clears it in an effect (the `createdEmail` pattern, safe under `StrictMode`), and passes `entry="signed-out"`. The scene then starts in the connected pose and the screen calls `reset()` 120 ms after it is ready, not after the click, so the pull-back is visible even though the scene is rebuilt. On this entry only, the canvas is shown without the 0.9 s crossfade (João, 2026-11-30): with it, most of the pull-back would be drawn half transparent over the unplugged static image. Rejected: delaying the pull-back until the crossfade ends. With reduced motion the scene starts unplugged and `reset()` is not called. `connect()` during the pull-back stops it and plugs in from the current pose. `useEndOpenSession` does not set the marker. A reload loses it. Rejected: navigation state from `useSignOut` (the guard's redirect wins the race and the menu's per-call callback never runs); keeping the scene alive for the whole session (holds a WebGL context while the user works, contradicts F4).

### D9. Light page background and fixed light sign-in screen

The light scheme `--background` becomes `#F4F6FA` (D3 of the study). The sign-in screen uses its own palette from the prototype under a root class and ignores `prefers-color-scheme`. Under a dark scheme the cover still ends in `#F4F6FA` and fades into the dark page (P1, decided).

### D10. Files, CSS and font (approved D12)

```text
src/features/auth/
  assets/      Geist variable .woff2 · OFL license text
  components/  sign-in-screen · sign-in-form · password-field · form-message · brand-mark
               scene-stage · static-scene · sign-in.css
  queries/     use-sign-in-flow · use-connection (next to the existing identity and mutation options)
  lib/         sign-in-flow · connection-timeline · connection-clock · validate-credentials
               mount-scene (scene lifecycle: support check, deferred load, fallback, release)
               spring · scene-motion · discharge-schedule · easing · watch-in-view
               prefers-reduced-motion
  types/       user · scene
  scene/       create-scene · constants · geometry · textures · materials · environment
               plug · socket · architecture · lights · cable · arcs · camera · frame-loop
               motion · connection
src/app/
  connection-transition.tsx · .css · -context.ts · -controller.ts
  routes/sign-in-route.tsx · routes/require-identity.tsx · use-sign-out.ts (marker)
```

Motion at rest (stage 3) keeps its time math in three pure modules, with plain numbers, no `three` import and no clock of their own. The render loop reads the real clock and passes it in; times are in seconds, and scene time starts when the scene is created. All constants are the prototype's.

- `spring`: `createSpring(stiffness, damping, position)` returns `{ advance(target, elapsedSeconds): number }`, one per axis of the two cable points (140 and 16, 38 and 7.5). It integrates with semi-implicit Euler in fixed steps of 1/120 s and carries the remainder to the next call, so the same elapsed time gives the same position however it is split into frames. A long gap leaves it finite and at its target.
- `scene-motion`: `approach(current, target, rate, elapsedSeconds)` is the exact exponential approach used by every smoothed value (parallax uses rate 3.2); `calmFloat(amplitude, isBusy, elapsedSeconds)` moves the floating amplitude towards 1, or 0.28 while busy, at rate 3; `floatPose(seconds, amplitude)` returns the prototype's floating pose `{ x, y, yaw, roll }`, with `x` as an offset from `IDLE_X`; `introAt(seconds)` returns `{ camera, lights }`, the camera eased out from 0.1 to 2.0 s and the amber lines eased in and out from 0.3 to 1.2 s. Scene time never goes back, so suspension, resizing and form activity do not replay the introduction, and each arrival at the screen is a new visit.
- `discharge-schedule`: `createDischargeSchedule(random)` returns `{ due(seconds, isBusy): number }`, the number of idle discharges to start now. The first burst is at 1.9 s. A burst has `1 + floor(random × 2.6)` discharges, the one of index `i` delayed by `i × (0.05 + random × 0.08)` s, and the next burst starts 1.5 s (2.6 s while busy, as read when the burst starts) plus `random × 3.2` s after it. Times are absolute in scene time, so they do not drift with the frame rate. Bursts missed while suspended are not replayed together.

As in the prototype, only mouse pointer moves over the stage steer the parallax, and the camera returns to its rest view when the pointer leaves. The scene keeps this per-frame motion, with the busy state and the floating amplitude, in `scene/motion` (`createMotion`), which since stage 4 also applies the connection; `create-scene` assembles the scene and handles drawing, resizing and release. The screen forwards its pending state to `setBusy`, also to a controller that becomes ready while the sign-in is already pending.

Deviation in the parallax amplitude (approved by João on 2026-11-30, after trying 1x, 1.5x and 2x previews): the yaw and pitch that the mouse causes are twice the prototype's, 0.116 and 0.072 rad (±6.65° and ±4.13°) instead of 0.058 and 0.036. Only these two factors in `scene/camera` change: the smoothing rates, the offsets of the introduction, the camera push and the framing stay. In still captures at four viewport sizes no part of the plug or socket was cut or reached the brand. Known trade-off, accepted: with the pointer in the lower right corner the pins look almost touching the socket, and at the left corners the socket is seen more from the side. Rejected: 1x (the prototype, discreet) and 1.5x (recommended by the executor, more separation between plug and socket).

Trade-offs: 1/60 s steps would repeat the prototype exactly at 60 FPS, but leave every other frame still at 120 Hz; with 1/120 s the difference at 60 FPS is not expected to be visible and is checked in the stage 3 evidence. Rejected: the prototype's per-frame `dt` with a cap (slows motion at low frame rates, F3) and a countdown for discharges (drifts by up to one frame per burst). The browser tests observe real behavior from outside: draw calls to the screen, animation frame requests and the camera's `viewMatrix` uniform; busy calming and discharge timing are proven by the pure tests and the stage evidence.

The prototype CSS is ported almost as is, every selector under `.sign-in`, with no `body` rules. F7: footer and placeholder use `#5A6580`. F8: the message text is removed after its hide transition and `aria-describedby` points only from the failing field. Geist (OFL) is a local variable `.woff2` under `src/features/auth/assets/` referenced from `sign-in.css`, so Vite hashes it and nginx's `/assets/` cache rule applies; the OFL text goes next to it. The study suggested `public/`, which would skip hashing. Rejected: Tailwind classes for the prototype CSS (visual drift), Google Fonts (third-party request).

One deviation in the entrance animation (approved by João on 2026-11-30): the heading, text, form and footer keep the prototype's `rise` slide of 8 px, with its 0.6 s duration, curve and delays (heading 0 s, text 0.06 s, form 0.12 s, footer 0.3 s), but without the opacity fade, so text is never painted below its final contrast. It runs only without a reduced motion preference, and fills backwards only, so no transform remains once it ends. `sign-in-screen` only renders; `use-sign-in-flow` orchestrates the mutation, the flow reducer, field refs and focus. Rejected: the original fade (low contrast while it runs).

Second deviation (approved by João on 2026-11-30): the failure message fades its opacity only on the way out. On the way in it expands at full opacity, so its text never appears below its final contrast. Rejected: the prototype's fade in both directions.

### D11. Three.js migration and lights (approved D13, D14)

Per the study's table: ESM imports, no `ColorManagement.legacyMode`, `outputColorSpace = SRGBColorSpace`, `colorSpace` on color textures only, `PCFShadowMap`, `webgl2` only, and the PMREM texture assigned to every PBR material's `envMap` (confirmed in 0.187.0 source: without `material.envMap`, `envMapIntensity` is replaced by `scene.environmentIntensity`). No `rim` light. Lights start from the study's physical values (hemisphere 1.01, side 1.73, key ≈ 58, wash ≈ 24) and point lights are recalibrated by eye against the r149 baseline in the order: tone mapping, environment, hemisphere and side, key, wash, points, shadows. Changing `ShaderChunk` is not authorized. Pins keep the prototype length (tips at x ≈ 1.04, hidden by occlusion); the contract applies to the body touching the rim.

Calibration result (stage 2). Each component was isolated in both renderers at the same still pose (the prototype under reduced motion) and searched with `intensity` and `decay` only. With every light and the environment off, both frames are identical pixel by pixel. Values that differ from the prototype:

| Parameter                      | Prototype (r149)   | 0.187.0        |
| ------------------------------ | ------------------ | -------------- |
| Hemisphere intensity           | 0.32               | 1.01           |
| Side directional intensity     | 0.55               | 1.73           |
| Key spot intensity             | 3.6                | 58             |
| Wash spot intensity            | 1.1                | 24             |
| Amber point 1 intensity, decay | 0.6, 1.5           | 1.16, 0.8      |
| Amber point 2 intensity, decay | 0.45, 1.5          | 0.67, 0.8      |
| Amber point 3 intensity, decay | 0.75, 1.5          | 1.12, 0.8      |
| Shadow map type                | `PCFSoftShadowMap` | `PCFShadowMap` |

Exposure (1.0), every `envMapIntensity`, light distances, angles, colors and positions, and the shadow bias, normal bias and map size are the prototype's; the shadow radius keeps its default, with no measurable effect from 0 to 4. The searched optima of the environment, side, key and wash were within 4% of these values and were not applied. The remaining difference comes mostly from the environment, which three prefilters differently now. The rest pose is the prototype's reduced-motion pose, with the cable control points already settled.

The light of the discharges, dark at rest, was calibrated in stage 3 the same way: isolated in both renderers at three arc positions, with only intensity and decay searched. Its intensity is the prototype's times 1.95 and its decay 0.7 instead of 1.4 (mean pixel difference 0.09, against 1.2 to 1.9 unconverted).

### D12. Visual evidence

A capture script outside the repository (it reads the references, D16) drives Playwright's Chromium with `page.clock` (fakes `performance.now`, timers and `requestAnimationFrame`), seeded `Math.random`, a fixed date, software WebGL and `page.route` for the API. Baseline: the r149 prototype in the same browser at 1440 × 900, with the CDN `three@0.149.0` and Google Fonts routed to local files, checked against captures 01 and 06. Each stage compares side by side with its capture and measures mean color in fixed regions (plug face, rim, column, amber halo, floor, wall); pixel equality across versions is not required. Stage 1 validates that the fake clock drives the scene. Approved copy differences are listed as expected. Stage 4 compares only the 3D layer of the connection (captures 04 to 06, with the baseline's DOM flash held transparent where it would cover the scene); capture 07, the flash itself, is compared in stage 5, which adds the transition layer. Fluidity is checked on a real GPU (desktop and phone); software captures prove nothing about performance. Only the comparison images needed go to the PR.

### D13. Delta against an unarchived base

`openspec validate --strict` does not check that MODIFIED headers exist in a base spec, and `openspec/specs/auth` does not exist yet. The three MODIFIED blocks copy the full requirements from `s1-04-web-authentication/specs/auth/spec.md` with identical headers, and keep every scenario name of the base (OpenSpec refuses to archive a MODIFIED block that drops a scenario; "Invalid fields are not submitted" is kept with new content). Checked in a scratch copy of `openspec/`: archiving this change first fails ("MODIFIED … require an existing spec"); archiving `s1-04-web-authentication`, then `s1-04-web-user-administration`, then this change succeeds (+7, ~3) and the merged spec validates. Archive order is therefore a hard dependency, and Consolidation re-checks the base before archiving. Rejected: editing the unarchived F01 delta (rewrites approved history), ADDED-only requirements (the merged spec would keep "Entrar no portal" and native validation), archiving F01 from this change (needs João's own archive confirmation).

### D14. ADR

Holding the reveal across routes in `src/app` and adding a runtime 3D dependency are cross-cutting. During Consolidation, write a new ADR (next free number, checked at that moment against open PRs) that references ADR-0001 without editing it.

## Risks / Trade-offs

- [Releasing the scene delays the reveal on weak machines: `loseContext()` waits for queued frames, and the contact sprite compiles at the contact] → not handled now (João, 2026-11-30). Stage 4 measured +13 to +30 ms on the route with an Intel GPU and 2.5 to 6.3 s in software rendering. A later A/B measurement on that GPU put the route at 450 ms with the real backend and 466 ms with a simulated one, and at 434 to 437 ms without the forced loss or with it deferred, with little change at the end of the fade. João accepted the slack as a limitation for now; the measured, estimated and unproven parts are in the change document. Check the flash and any stall on a phone in the stage 6 evidence, and defer the release only if a stall is visible.
- [Reduced motion preference changed while the screen is open] → the scene follows it at once, as the prototype does (João, 2026-11-30).

- [Scene creation blocks the main thread after the form appears] → measure with CPU throttling and on a phone; if it hurts input, split texture generation across frames.
- [Slow `me` stretches the transition] → the 1,000 ms limit (P2); no internal content before the answer either way.
- [`refetchOnReconnect` or another `me` refetch during the 420 ms writes the user early] → the cover limit releases the screen; navigation is merely earlier.
- [Cookie not stored, `me` answers `401` after a successful sign-in] → today's behavior: the form is shown again with no message; unchanged here.
- [Headless Chromium runs the real scene in e2e] → tests that sign in wait about 0.75 s more; captures use the fake clock.
- [Lights do not converge with recalibration] → stop and ask; `ShaderChunk` needs João's approval.
- [Sign-in tests depend on copy] → the shared harness (`submitSignIn`, `expectSignedOut`) is updated once; about 11 test files and 3 e2e specs read the old copy.
- [Archive order] → D13.
- [Local tooling] → `pnpm` is not on the PATH and corepack fails, and this worktree has no `node_modules`; installing `three` needs a working pnpm 12 to update the lockfile.

## Migration Plan

No data migration. Rollback is a revert of the change. `three` loads only on `/entrar`.

## Open Questions

None. P1, P2 and the revised fade (330 ms from 420 ms) were resolved by João on 2026-11-30; see `task.md`.
