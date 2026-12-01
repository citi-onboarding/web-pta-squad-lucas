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

### D2. Load after the first paint (approved D7; picture while loading revised by D16 in the final preview)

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

`lib/connection-timeline.ts` holds the pure times and easing (0, 100, 350, 420; 80 ms flash; 330 ms fade; 1,000 ms pull-back (D16); prototype curves). A `connection-clock` schedules `contact` at 350 ms and `reveal` at 420 ms with `setTimeout` and `performance.now()`, injected for tests. The scene reads the same start time to pose the plug but only draws; if it stops drawing, the reveal still fires. At acceptance the screen takes the skip path (reveal at once, plain cover) when the scene is not ready, not drawable (fallback), out of view (`IntersectionObserver`) or the page is hidden, or when reduced motion is on (with the reduced-motion fade). A scene chunk that resolves after acceptance is discarded. Springs integrate in fixed sub-steps and floating, arcs and the contact sprite use elapsed time (F3).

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

### D8. Sign-out entry marker (cover, delay and scene lifetime revised by D16)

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
               plug · plug-shape · plug-light · socket · socket-glow · architecture · lights
               cable · arcs · camera · frame-loop · motion · connection · rest-pose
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

The prototype CSS is ported almost as is, every selector under `.sign-in`, with no `body` rules. F7: the placeholder uses `#5A6580` (the footer that shared it was removed, D15). F8: the message text is removed after its hide transition and `aria-describedby` points only from the failing field. Geist (OFL) is a local variable `.woff2` under `src/features/auth/assets/` referenced from `sign-in.css`, so Vite hashes it and nginx's `/assets/` cache rule applies; the OFL text goes next to it. The study suggested `public/`, which would skip hashing. Rejected: Tailwind classes for the prototype CSS (visual drift), Google Fonts (third-party request).

One deviation in the entrance animation (approved by João on 2026-11-30): the heading, text and form keep the prototype's `rise` slide of 8 px, with its 0.6 s duration, curve and delays (heading 0 s, text 0.06 s, form 0.12 s), but without the opacity fade, so text is never painted below its final contrast. It runs only without a reduced motion preference, and fills backwards only, so no transform remains once it ends. `sign-in-screen` only renders; `use-sign-in-flow` orchestrates the mutation, the flow reducer, field refs and focus. Rejected: the original fade (low contrast while it runs).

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

### D15. Approved visual polish and footer removal

Approved by João on 2026-11-30 over local previews, after Consolidation. The client mockup guides the look; its mechanical errors (horizontal holes, an octagonal recess) are not reproduced. Each item is a deviation from the prototype.

Mechanical contract, unchanged: pins at y = ±0.30 with their radius and length, nose and recess outline from `hexPts`, `alongX`, `IDLE_X`, `CONN_X`, the front face of the plug body (x = −0.30 in plug coordinates, same outline) touching the rim at x = −0.03, nothing of the socket in front of that plane, timeline, camera, parallax (D10) and cable anchors and spring constants.

- **Socket.** The wide steel bezel becomes a thin stepped lip whose crest is the rim at x = −0.03. The plate has two tiers and wide chamfers; the recess walls slope and stay outside the nose; the holes are countersunk. An amber filament runs along the lip, bright on the right and off on the left, with painted spill and edge light; it follows the intro level and the contact energy of the other amber lines. The hard amber outline painted on the column around the plate becomes a soft glow.
- **Plug.** One amber body with a grained matte finish: a front tier behind a shallow groove, flat flanks with the chevron sunk into them and eight flat rear facets. Edges are rounded in 3 or 4 steps with area-weighted normals; angles over 50° stay hard. No section exceeds the prototype's envelope. The black seam ring is gone. The rear collar is faceted graphite and the cable sleeve is short and smooth. **The nose keeps its geometry and turns from black to graphite.** Pins are tinted by their normals, keeping radius and length. Painted light on edges, chevron, pins and cable is deliberately quiet.
- **Cable.** **Radius 0.19 → 0.225** (a contract constant, accepted). A procedural basket weave and a faint warm and cool outline drawn as a second pass over the same vertices.
- **Rest pose.** Total angles, in the XYZ order of the scene: turn around the axis 0.03, sideways −0.045, nose −0.09 rad (prototype: 0, −0.035, +0.025). The plug is placed so that its axis meets the middle of the two holes at the bottom of the recess (x = 0.3), which raises it to y ≈ 0.165 and moves it to z ≈ −0.076 without moving `IDLE_X`. The floating waves of D10 are added on top, unchanged. All rest offsets fade with the alignment (0–100 ms) and return with the pull-back, as before. Turning the nose down hardly shortens the 0.6 between the pins, so the lean costs little aim once the plug is raised; the turn around the axis costs about 0.3 per radian, so it stays small. Measured in the preview: 0.009 at rest, at most 0.078 over 60 s of floating, against a hole radius of 0.1. The floating error is larger than the 0.025 between pin and hole, which does not matter because the plug is aligned before it reaches the socket.
- **Free points of the cable.** To keep one continuous arc at every parallax view, the rest targets of the two free points move: the near one 0.47 closer to the plug and 0.09 lower, the far one 0.26 to the left and 0.79 lower, relative to the prototype's targets. These offsets fade with the alignment, so the connected cable is not affected by them.
- **Back wall.** Panels with cut corners, joints, insets, vents, fasteners, two static amber lines that stay clear of the brand and faint floor reflections, all on canvas textures: no new mesh or light. The textures cover only the region the camera can see (x −13 to 9, from the floor to y = 7.4, 58 px per unit) and their plain margins stretch beyond it.
- **Wordmark.** Paths on a 311 × 40 grid, traced from the reference the squad provided, which stays outside the repository. The symbol is the D.
- **Footer.** "Portal de Pedidos DistriLux · Uso interno" is removed.

Painted light is additive geometry with vertex colors lying on the surfaces, pulled forward only by polygon offset. No post-processing, `rim` light, `ShaderChunk` change, texture file or new dependency (`mergeGeometries` ships with `three`).

Cost measured in the preview at 1440 × 900 at rest, against `d8635bd`: triangles 18,046 → 34,310, draw calls 55 → 54, lights 8 and textures 13 unchanged, programs 11 → 17; the two back wall textures grow from 1024 × 360 to about 1276 × 568 (about 4 MB more GPU memory, estimated). Frame rate on a phone is not measured (task 6.5).

Verification: the footer, the brand's name and lack of typeset text, the aim of the pins (through the real motion of the scene, without WebGL) and the mechanical contract (from the real plug and socket geometry) are automated. Shapes, materials, light levels, the back wall, the arc of the cable and the fidelity of the wordmark have no behavior an assertion can judge without restating the drawing, so they are checked by captures. The static fallback keeps its earlier drawing of plug and socket.

Rejected: the socket with a status light and screws; the stronger painted light and the more polygonal body of earlier previews; the three quarter pose of earlier previews (its pins missed the holes by 0.19 and 0.17); aiming by moving `IDLE_X`. No new ADR: the choices are local to the sign-in scene and reversible (checked again in 9.6).

### D16. Transitions of the final preview

Approved by João on 2026-11-30 over the final local preview. It replaces parts of D2, D5, D7 and D8.

- **Opening.** The stage has three states, exposed as `data-scene`: `loading` (stage background and brand only), `ready` (canvas fades in over 0.45 s) and `fallback` (static SVG). The static SVG is rendered only in `fallback`. `index.html` paints the root in the stage tone until the application mounts, and declares `lang="pt-BR"` and the title "DistriLux". Rejected: the static SVG while loading, which reads as a worse version of the scene.
- **Leaving after "Sair".** `coverSignOut` shows a `dark` cover (`#050A18`) that enters over 340 ms (180 ms with reduced motion) and returns a promise that resolves once it is opaque; `useSignOut` waits for it before clearing identity. The sign-in route settles only after the stage reports a painted picture (two animation frames after `ready` or `fallback`), and the dark cover then waits two frames and leaves over 600 ms (300 ms). Its limit is 6,000 ms from the moment it is opaque, because a first scene takes longer than a page. Both directions are CSS animations: removing a running animation would keep a transition from starting. The sign-in route reports the form as shown only with a painted picture on every arrival, so the flash used when a destination turns out to be unauthorized also waits for it, within the 1,000 ms limit.
- **Kept scene.** `mountScene` appends the canvas to a host element that moves with the scene, and the scene listens to that host. Leaving the sign-in screen removes the host and keeps at most one scene. Off the document its frame loop stops, because the host leaves the view. The next return from "Sair" appends the host again and calls `rewind(isConnected)`, which restarts the scene's clock reading, clears the last connection, pull-back, busy state and pointer, ends the introduction and draws one frame before the cover fades. Any other arrival disposes the kept scene and builds a new one, so the introduction still plays. A kept scene whose context was lost is disposed, never shown. A lost context while on screen disposes the scene and shows the fallback. This reverses the rejection in D8 of keeping the scene alive: one WebGL context now stays allocated while the user works, in exchange for a return with no white screen and no lesser picture.
- **Pull-back.** 260 ms after the scene is ready (before: 120 ms) and over 1,000 ms (before: 750 ms), on the same curves, so that the retreat is seen after the longer cover.
- **Signing in.** Unchanged: the prototype flash (350, 420, 80 and 330 ms). Rejected after previews: an electric effect and a slower flash.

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
