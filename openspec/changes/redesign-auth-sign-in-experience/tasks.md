## 1. SDD

- [x] 1.1 Write task, proposal, delta spec, design and tasks
- [x] 1.2 João resolves pending decisions P1 (dark scheme at the reveal) and P2 (reveal limit) in `task.md`; update spec and design with the answers
- [x] 1.3 Restore a working toolchain in this worktree: pnpm 12 on the PATH and `pnpm install --frozen-lockfile` (no `node_modules` yet; corepack fails)
- [x] 1.4 Generate the r149 baseline outside the repository (design D12): prototype at 1440 × 900 and 390 × 844 in Playwright's Chromium, CDN and fonts routed to local files, fake clock, seeded `Math.random`; confirm it reproduces captures 01 and 06 and that the fake clock controls the scene timeline
- [x] 1.5 João reviews the artifacts and confirms the first Red

Each Red, Green and Refactor transition below needs João's explicit confirmation, explained in Portuguese beforehand. A test that already passes is recorded as regression coverage, not as Red. A Refactor with no concrete gain is skipped with the reason recorded. Every stage ends with a screenshot compared side by side with its capture (and the r149 baseline where noted) and a short summary of what matches, what differs and why.

## 2. Stage 1: form and states

- [x] 2.1 Red: the developer writes the tests for "Sign-in screen", "Sign-in with email and password" and "Sign-in fields and pending submission" (screen content, show/hide password, Caps Lock hint, three validation messages with field marking, focus and no request, editing clears the failure, hidden message not announced, rejected credentials clear and focus the password and keep the email, pending "Entrando…", repeated submission sends one request), using MSW for `POST api/v1/auth/login`; update the shared harness (`submitSignIn`, `expectSignedOut`) and the existing tests and e2e checks that read the old copy; run them and record the failures
- [x] 2.2 Green: redesigned form (prototype CSS scoped under `.sign-in`, local Geist, F7 colors, F8 message handling), `validate-credentials`, the `sign-in-flow` reducer for idle, busy and error, `authenticate` injected by `SignInRoute` (design D4, D6); no scene yet, the stage shows a plain placeholder
- [x] 2.3 Refactor review: extracted `useSignInFlow` into `queries/use-sign-in-flow.ts`, with no behavior or test change
- [x] 2.4 Evidence: right panel at 1440 × 900 compared with captures 01, 02 and 03 (copy differences approved in D2 listed as expected); `vitest` narrow run, `tsc --noEmit`, `eslint .`, `openspec validate redesign-auth-sign-in-experience --strict`; short summary

## 3. Stage 2: static scene

- [x] 3.1 Add `three@0.187.0` and `@types/three@0.187.0` (approved D6)
- [x] 3.2 Red: the developer writes the tests for "Sign-in illustration" (static image first, form usable while loading, no WebGL2, chunk failure, context lost, scene not recreated by typing or failures, illustration label) with an injected fake scene loader, plus a Playwright check that disables WebGL2 and still signs in; run them and record the failures
- [x] 3.3 Green: `SceneStage`, `static-scene` (prototype SVG), `import()` after the first paint, WebGL2 check, controller ref, `dispose` of listeners, observers, geometries, textures and renderer (F4, F5); port geometry, materials, environment, textures, architecture and lights at a fixed rest pose with the migration of design D11, without `rim`
- [x] 3.4 Refactor review: moved `offersWebGL2` and `mountScene` to `lib/mount-scene.ts`, with no behavior or test change
- [x] 3.5 Evidence: rest pose compared with capture 01 and the r149 baseline; light calibration in the order of design D11 with region color measurements; `dist` shows `three` outside the entry chunk; static SVG screenshot; short summary

## 4. Stage 3: rest, parallax and discharges

- [x] 4.1 Red: the developer writes the tests for "Illustration motion at rest" (no frames out of view or with the tab hidden, resume, no parallax from touch or pen, busy calms the scene) with Playwright and an instrumented `requestAnimationFrame`, plus pure tests for fixed-step springs and elapsed-time motion; run them and record the failures
- [x] 4.2 Green: render loop with suspension, intro once per visit, floating, mouse parallax, cable springs in sub-steps, idle discharges and busy mode (F3, F9 measured before any change)
- [x] 4.3 Refactor review: moved the per-frame motion at rest, with the busy state and the floating amplitude, to `scene/rest-motion.ts`, with no behavior or test change
- [x] 4.4 Evidence: after the intro compared with capture 01, busy compared with capture 03, frame-rate independence checked at a throttled frame rate; short summary

## 5. Stage 4: connection sequence

- [x] 5.1 Red: the developer writes the tests for "Connection sequence after accepted credentials" (pure timeline at 0, 100, 350, 420 and 750 ms; contact and reveal scheduled by the clock; no sequence on any failure; skip path when the scene is not ready, not drawable, out of view or the tab is hidden; late chunk discarded; reveal fires even if the scene stops drawing) with the injected clock and fake scene; include already that a reduced motion preference skips the sequence (design D5), while the rest of "Reduced motion" stays in stage 6 (6.1); run them and record the failures
- [x] 5.2 Green: `connection-timeline`, `connection-clock`, `connect()` in the scene (alignment, insertion, push, contact discharge, sprite, energy), `onContact(point)` and `onReveal(user)` from the screen (design D5); `SignInRoute` passes its current handler as `onReveal`, so the identity is written at the reveal, after the second cancellation (design D6, moved here from 6.2 with João's approval)
- [x] 5.3 Refactor review: renamed `scene/rest-motion.ts` to `scene/motion.ts` (`createMotion`), which now also drives the connection, with no behavior or test change
- [x] 5.4 Evidence: the 3D layer at about 60 and 220 ms and at the contact compared with captures 04 to 06 and the r149 baseline at the same instants (design D12); capture 07, the flash, is left to 6.4; short summary

## 6. Stages 5 and 6: reveal, sign-out, responsiveness, reduced motion and fallback

Stages 5 and 6 run as one grouped cycle (approved by João on 2026-11-30): one Red, one Green and one Refactor, each needing João's acceptance. Inside each phase, stage 5 (destination reveal and sign-out) comes before stage 6 (responsiveness, reduced motion and fallback). Screenshots and a short summary are recorded separately for each stage at the end of Green, before João accepts it.

Verification is lean (approved by João on 2026-11-30). During the cycle, run the tests of the affected parts. Run the full suite (`pnpm verify`, `pnpm format:check`, `pnpm build` and `pnpm test:e2e`) before each commit and at Consolidation. Limit evidence to the required screenshots and to what the tests do not cover, without investigating small differences. The gates that `AGENTS.md` requires still apply at handoff.

- [x] 6.1 Red: the developer writes the tests of both stages, runs them and records the failures
  - Stage 5: "Destination revealed after identity confirmation" (prompt, slow and over-the-limit identity answers, identity failure and `401` after sign-in, no internal content before confirmation, cover not interactive), the existing "Late anonymous identity answer" with the deferred write, and "Return to sign-in after sign-out" (pull-back after "Sair" and its `401`, introduction after a reload, an ended session or password creation, empty fields, back navigation), with MSW and fake timers; Playwright + axe for the reveal
  - Stage 6: "Reduced motion" (still scene with no frames between two captures, fade without flash, unplugged at once after sign-out, preference changed while open) and "Sign-in layout across viewports" (390 px with and without reduced motion, at rest and with a failure, no horizontal scroll, axe clean; 1440 × 900 without page scroll), Playwright + axe
  - Tests that already pass, including layout checks served by the CSS and camera framing ported earlier, are recorded as regression coverage (João, 2026-11-30)
- [x] 6.2 Green
  - Stage 5: `connection-transition` above the router (flash, cover, release, limit), settle reports from `RequireIdentity` and `SignInRoute` (the identity written at the reveal was done in 5.2), sign-out marker and `entry="signed-out"`, scene starting connected with `reset()`, light page background (design D7 to D9, P1 and P2 as decided)
  - Stage 6: narrow layout with the compact scene and camera framing (`w < 560`), render on demand under reduced motion (F6), final static fallback
- [x] 6.3 Refactor review: skipped because of the deadline (João, 2026-11-30). Three behavior-preserving improvements stay pending:
  - give the scene arcs an explicit clear, instead of the still picture calling their update twice
  - replace the `introSeconds` offset of 10 with an explicit "introduction already done" option
  - rename `isRevealed` to `isAwaitingPage` in the transition controller
- [x] 6.4 Stage 5 evidence, at the end of Green: flash covering the screen compared with capture 07, the reveal into each role destination at 1440 × 900 (no capture target; capture 08 does not apply), the sign-out pull-back compared with the r149 baseline; short summary
- [ ] 6.5 Stage 6 evidence, at the end of Green: 390 × 844 at DPR 2 compared with capture 09, reduced motion and fallback screenshots, fluidity on a real GPU on desktop and on a phone, including whether releasing the scene stalls the reveal (design, Risks); short summary. Screenshots recorded; fluidity on a real GPU on desktop and phone is still pending with João

## 7. Consolidation

- [x] 7.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, strict OpenSpec validation, skills check), `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e`
- [x] 7.2 Run `pnpm exec openspec validate redesign-auth-sign-in-experience --strict`
- [x] 7.3 Verify the flow against a real local backend (cookie, `me` after sign-in, sign-out) and label any evidence as simulated or real (real backend of `origin/develop` `14691cf` with a disposable database; every flow passed; the transition ends later than nominal, a limitation accepted for now and recorded in the change document)
- [x] 7.4 Write `docs/changes/redesign-auth-sign-in-experience.md` and the ADR of design D14 with its index entry
- [ ] 7.5 Before archiving, confirm `s1-04-web-authentication` is archived and `openspec/specs/auth/spec.md` still matches the MODIFIED blocks' base (design D13); refresh the blocks if it changed
- [ ] 7.6 Obtain explicit confirmation immediately before archiving

## 8. Adjustment: mouse parallax amplitude

Approved by João on 2026-11-30, after Consolidation: the mouse parallax is twice the prototype's. The Red was run and accepted as its own phase. On 2026-11-30 João then authorized a single cycle for each remaining part of the pull request: the tests are still written first and seen failing, with no pause between Red, Green and Refactor. This departs from the phase confirmation rule of `AGENTS.md` and is declared in the pull request. It ends before 7.5.

- [x] 8.1 SDD: record the amplitude in the spec ("Illustration motion at rest"), design D10 and the visual contract of `task.md`
- [x] 8.2 Red: the developer writes the tests for the amplitude at the edges and corners (pure camera pose and a Playwright + axe check on the real scene), keeping as regression coverage the mouse-only parallax, the return to rest, the parallax off while connecting and with reduced motion, and the unchanged smoothing and introduction offsets; run them and record the failures
- [x] 8.3 Green: double the two mouse factors in `scene/camera`
- [x] 8.4 Refactor review: skipped with João's acceptance (2026-11-30); the change is two constants, with nothing to restructure
- [x] 8.5 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, strict OpenSpec validation, skills check), `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e`, check the corners again on the real build, and update the change document

## 9. Adjustment: approved visual polish and footer removal

Approved by João on 2026-11-30 over local previews (design D15). The Red was run and accepted as its own phase. On 2026-11-30 João then authorized a single cycle for each remaining part of the pull request: the tests are still written first and seen failing, with no pause between Red, Green and Refactor. This departs from the phase confirmation rule of `AGENTS.md` and is declared in the pull request. It ends before 7.5.

- [x] 9.1 SDD: record the footer removal, the wordmark, the rest pose and the seated plug in the spec, the approved deviations and the visual-only items in design D15, and the proposal and `task.md`
- [x] 9.2 Red: the developer writes the tests for the screen without a footer, the wordmark without typeset text and the pins aimed at the holes (still picture and floating, through the real scene motion), keeping as regression coverage the brand's name, the alignment from 100 ms and the mechanical contract of the plug and socket geometry; drop the footer from the entrance check in the browser; run them and record the failures
- [x] 9.3 Green: port the approved preview: socket, plug, cable, rest pose, back wall, wordmark and footer removal
- [x] 9.4 Refactor review: the optional refactor was waived with João's authorization (2026-11-30)
- [x] 9.5 Evidence: still picture of the real build compared with the approved preview at 1440 × 900 and 390 × 844; aim and mechanical contract covered by tests. Waived because of the deadline: captures of the connected pose, parallax corners, static fallback and wordmark overlay, and repeating the clearance and release measurements
- [x] 9.6 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, strict OpenSpec validation, skills check), `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e`, evaluate the ADR again and update the change document

## 10. Adjustment: transitions of the final preview

Approved by João on 2026-11-30 (design D16), in a single cycle: tests first and seen failing, with no pause between phases.

- [x] 10.1 SDD: record the loading stage, the dark cover after "Sair", the kept scene and the longer pull-back in the spec, design, task and proposal; keep the sign-in flash unchanged
- [x] 10.2 Red: tests for the stage states, the painted report, the kept scene (reuse, single instance, lost context, StrictMode, other arrivals), the dark cover timings and the pull-back of 1,000 ms; record the failures
- [x] 10.3 Green
- [x] 10.4 Refactor review: the optional refactor was waived with João's authorization (2026-11-30)
- [x] 10.5 Run the gates, update ADR-0005 and the change document

## 11. Pull request review fix (2026-12-02)

Found by the pull request review (F-05). Red and Green were run as separate phases with confirmation.

- [x] 11.1 Red: a test where building the scene fails after the renderer exists (`src/features/auth/__tests__/create-scene-failure.test.ts`); it failed because the WebGL context was never released
- [x] 11.2 Green: `createScene` builds the rest of the scene inside a `try`; on failure it disposes the renderer and forces its context loss before rethrowing, so the static image still takes over
- [x] 11.3 Refactor review: skipped; the change only moves the body into `buildScene`
- [x] 11.4 Run typecheck, lint, the tests and the sign-in end-to-end tests, and update the change document

## 12. Pull request review fix: rejected credentials message (2026-12-02)

Found by the pull request review (F-02). The PRD fixes the exact text "E-mail ou senha incorretos", which the earlier `s1-04-web-authentication` spec and the manager app also use. Red and Green were run as separate phases with confirmation.

- [x] 12.1 SDD: proposal, delta spec and task use the PRD text
- [x] 12.2 Red: the unit and end-to-end tests expect the exact text; five unit tests failed because the screen showed the prototype's longer message
- [x] 12.3 Green: the rejected message is "E-mail ou senha incorretos"
- [x] 12.4 Refactor review: skipped; the change is one string
- [x] 12.5 Run typecheck, lint, the tests and the sign-in end-to-end tests, and update the change document
