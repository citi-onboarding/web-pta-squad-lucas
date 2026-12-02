## Why

The sign-in screen delivered by `s1-04-web-authentication` is a plain form. The squad approved a redesign based on the DistriLux prototype: a real-time 3D scene where the brand plug waits in front of an NBR 14136 socket and "connecting is signing in". This change brings that experience to the real sign-in, without weakening any session, identity or role rule already specified for `auth`. The task is in `task.md` next to this proposal; decisions D1 to D16 were approved by João on 2026-11-29.

## What Changes

- **Sign-in screen redesign (BREAKING for copy and tests):** new heading "Bem-vindo(a) de volta", text "Acesse sua conta na DistriLux.", label "E-mail corporativo", placeholders, show/hide password, Caps Lock hint. The prototype's footer line is not shown (removed by João on 2026-11-30). The screen is always light. Every test and end-to-end check that looks for "Entrar no portal", "Use o e-mail e a senha da DistriLux." or the "E-mail" label changes.
- **Approved visual polish (BREAKING for copy: footer removed):** a more detailed socket and plug after the client mockup, a rest pose with the pins aimed at the holes, a detailed back wall, a thicker curved cable and the DistriLux wordmark whose symbol is the D (design D15). The mechanical contract of the connection does not change.
- **Own field validation (BREAKING):** the form stops relying on browser validation. It shows its own messages, marks the invalid field and moves focus to it.
- **Rejected credentials:** the message stays "E-mail ou senha incorretos" (the PRD text; the prototype's second sentence was dropped in the pull request review on 2026-12-02), the password is cleared and marked invalid, and the email is kept.
- **Kept from F01:** "Entrando…" with the button disabled, the `400`, `429`, connection and server reasons, identity and sign-out failures, the "Senha criada" notice and every identity, destination, menu and sign-out rule.
- **3D illustration:** a decorative real-time scene (idle floating, mouse parallax, occasional discharges). Only the stage background and brand are shown while it loads; a static illustration appears whenever 3D is unavailable. It never blocks or delays signing in.
- **Connection sequence:** after the server accepts the credentials, the plug aligns, plugs in, discharges and a light flash covers the screen. The role destination is revealed under the flash, and the reveal waits for the identity check of the destination, up to a limit.
- **Return after "Sair":** the sign-in screen shows the plug pulling back from the socket.
- **Reduced motion, narrow screens and fallback:** no intro, floating, parallax, discharges or flash; a compact scene above the form at narrow widths.
- **Light page background:** internal pages use `#F4F6FA` in the light color scheme, the tone the flash ends in (D3).
- **New runtime dependency:** `three@0.187.0`, plus `@types/three@0.187.0` for development, loaded only after the form is painted.

### In scope

The items above, the real `POST api/v1/auth/login` flow, and the six stages João asked for: form and states; static scene; idle, parallax and discharges; connection sequence; destination reveal and sign-out; responsiveness, reduced motion and fallback.

### Out of scope

- The prototype's fictitious dashboard (capture 08), redesigning menus or internal pages, and any business content.
- "Esqueceu sua senha?" (link and screen): the backend answers `409` to a new invitation for a user who already has a password, so the D4 condition was not met.
- "Usar acesso de teste" and any credential in the bundle. A simulated authentication exists only in tests and captures.
- The prototype's `rim` light (it never reached the prototype's scene) and any change to Three.js shader chunks.
- Backend changes, session rules, mobile app, design system, `DESIGN.md`.
- Copying the reference materials (HTML, captures) into the repository.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `auth`: the sign-in screen content, field validation and rejected-credential behavior change; the sign-in illustration, the connection sequence, the revealed destination and the return after sign-out are added. The base `auth` spec is still the delta of the unarchived change `s1-04-web-authentication`; see design D13 for how this delta depends on it.

## Impact

- **Business:** the first screen every user sees matches the approved identity. Signing in takes about 0.75 s longer when the scene is visible, and never longer than the identity check plus a fixed limit.
- **Security:** unchanged contract. The credential stays in the `HttpOnly` cookie, the password is never stored, server text is never shown, and no test credential or simulated authentication reaches the bundle. The destination is still shown only after the server confirms identity (ADR-0001).
- **API contract:** none. Consumes `POST api/v1/auth/login`, `GET api/v1/auth/me` and `POST api/v1/auth/logout` as before.
- **Code:** `src/features/auth` (screen, form, flow, scene), `src/app` (sign-in route, identity guard, sign-out, a transition layer above the router), `src/shared/styles/globals.css` (light background), the shared test harness and many sign-in tests, `e2e/`. A new ADR is planned for the cross-route transition and the 3D dependency.
- **Performance:** Three.js (roughly 0.5 to 0.7 MB minified, to be measured in the build) in a separate chunk requested only on the sign-in screen. Scene creation blocks the main thread briefly after the form is usable; measured on real hardware.
- **Dependencies:** `three@0.187.0` (runtime) and `@types/three@0.187.0` (development), approved in D6.
