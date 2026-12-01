---
title: Redesign the sign-in with the DistriLux 3D connection scene
date: 2026-11-29
owners: [João]
tags: [web, auth, sign-in, 3d, sprint-1]
related_specs: [openspec/changes/s1-04-web-authentication/specs/auth/spec.md]
related_adrs: [ADR-0001]
---

# Redesign the sign-in with the DistriLux 3D connection scene

## Objective

Replace the plain F01 sign-in form with the approved DistriLux prototype: a light form next to a real-time 3D scene in which the brand plug connects to an NBR 14136 socket when the server accepts the credentials, revealing the user's real role destination. Every session, identity, destination and sign-out rule of `auth` and ADR-0001 stays as it is.

## Scope

### Included

- Prototype copy and form states: heading, text, labels, placeholders, show/hide password, Caps Lock hint (no footer line); own validation messages with `novalidate`; rejected credentials clear the password.
- Kept from F01: "Entrando…" with a disabled button; `400`, `429`, connection and server reasons; identity and sign-out failures; the "Senha criada" notice.
- 3D scene (Three.js 0.187.0) loaded after the first paint, over the plain stage background and brand, static SVG only as fallback, idle floating, mouse parallax, discharges, suspension out of view.
- Connection sequence on acceptance, flash in `#F4F6FA`, reveal of the real role destination after its identity check, with a limit.
- Pull-back of the plug after "Sair".
- Reduced motion, 390 px layout, Playwright + axe, visual comparison with captures 01 to 07 and 09 and with an r149 baseline.
- Light page background `#F4F6FA` for internal pages.

### Out of scope / Non-goals

- The prototype's fictitious dashboard (capture 08), menu or page redesign, focus moves after the reveal.
- "Esqueceu sua senha?" link and screen (backend answers `409` to a new invitation for a user with a password).
- "Usar acesso de teste" or any credential or simulated authentication in the bundle.
- The `rim` light; changes to Three.js shader chunks.
- Backend, mobile, session rules, design system, `DESIGN.md`.
- Copying the reference HTML or captures into the repository.

## Rules and contract

| Item       | Definition                                                                                                                                                                                                                                                                                                 |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fields     | Email: required, trimmed, must match `^[^\s@]+@[^\s@]+\.[^\s@]+$`, sent as typed otherwise. Password: required, never stored. Validation order: empty email, malformed email, empty password; one message at a time.                                                                                       |
| Uniqueness | Not applicable.                                                                                                                                                                                                                                                                                            |
| Listing    | Not applicable.                                                                                                                                                                                                                                                                                            |
| Update     | Not applicable.                                                                                                                                                                                                                                                                                            |
| Deletion   | Not applicable.                                                                                                                                                                                                                                                                                            |
| Errors     | Invalid field: own message, field marked and focused, no request. `401`: "E-mail ou senha incorretos. Confira os dados e tente novamente.", password cleared, marked and focused. `400`, `429`, connection, server or contract failure: F01 reasons, password kept. No connection sequence on any failure. |

Visual and timing contract, unchanged without João's authorization: NBR pins at y = ±0.30, nose and recess from `hexPts`, same `alongX` mapping, `IDLE_X = -1.5`, `CONN_X = 0.27`, body touching the rim at x = −0.03; alignment 0–100 ms, insertion 100–350 ms, discharge and flash at 350 ms (80 ms), reveal from 420 ms ending at 750 ms with an immediate identity answer; parallax off while connecting; reduced motion without intro, floating, parallax, discharges, sprite or flash; static fallback with working sign-in; suspension out of view or with the tab hidden; motion independent of frame rate; labels, `aria-invalid`, `role="alert"`, visible focus, Enter submits, `aria-pressed` toggle; connection only after the promise resolves; ADR-0001, cookie outside JavaScript, failure text chosen by kind and never from the server.

Authorized change (João, 2026-11-30): the yaw and pitch of the mouse parallax are twice the prototype's, ±6.65° and ±4.13° at the edges of the illustration (design D10).

Authorized changes (João, 2026-11-30, design D15): cable radius 0.19 → 0.225; nose in graphite instead of black, same geometry; a rest pose that aims each pin at its hole (nose slightly down, plug raised and shifted sideways, `IDLE_X` unchanged); new socket and plug looks; a detailed back wall; the wordmark whose symbol is the D; no footer line. Everything else in the contract above stays.

Authorized changes (João, 2026-11-30, design D16): no static picture while loading and a 0.45 s fade of the scene; after "Sair", a dark cover (340 ms in, 600 ms out) that waits for the painted picture up to 6 s, one 3D scene kept between visits of the sign-in screen, and a pull-back of 1,000 ms starting 260 ms after the scene is ready. The sign-in flash is unchanged.

## Acceptance criteria

- [ ] Given an anonymous visitor, when the sign-in screen opens, then the prototype copy, both fields and "Entrar" are shown, with no footer and no registration, recovery or test access option.
- [ ] Given the sign-in screen, then the brand is one wordmark named "DistriLux" whose symbol is the D, with no D typeset again.
- [ ] Given the scene at rest or still, then each pin, prolonged, points at its own socket hole, and the plug is on the socket axis 100 ms after the acceptance.
- [ ] Given an empty or malformed email or an empty password, when the form is submitted, then the matching own message is shown, only that field is marked and focused, and no request is sent.
- [ ] Given the server answers `401`, when the visitor signs in, then the two-sentence message is shown, the password is empty, marked and focused, and the email is kept.
- [ ] Given a pending sign-in, when Enter is pressed twice and the button clicked, then one request is sent and the button reads "Entrando…".
- [ ] Given the scene ready and in view, when the server accepts, then the flash starts at 350 ms and the destination is placed under it at 420 ms; nothing internal shows earlier.
- [ ] Given the destination's identity check answers late or not at all, when the reveal happens, then the cover stays until the answer or 1,000 ms, and no internal content is shown before confirmation.
- [ ] Given no WebGL2, a failed chunk, a lost context, a scene not ready, out of view or a hidden tab, when the visitor signs in, then the destination is reached.
- [ ] Given typing and failed attempts, when the visitor uses the form, then the scene is not recreated.
- [ ] Given a signed-in user, when "Sair" is confirmed, then the sign-in screen shows empty fields and the plug pulling back; any other arrival shows the introduction.
- [ ] Given reduced motion, when the screen opens and the visitor signs in, then the scene is still and the destination fades in without a flash.
- [ ] Given 390 px, with and without reduced motion, when the screen is scanned at rest and with a failure, then there is no horizontal scroll and axe reports no violations.
- [ ] Given each stage, when it ends, then a screenshot is compared with its capture and a short summary is recorded.

## Technical constraints

- Follow `AGENTS.md` and `openspec/config.yaml`; the spec delta is `specs/auth/spec.md` in this change.
- Dependencies approved: `three@0.187.0`, `@types/three@0.187.0`. No other new dependency; no `ShaderChunk` changes.
- Feature isolation: everything in `src/features/auth`; routes, guard, sign-out marker and transition in `src/app`.
- `SignInScreen` receives `authenticate`; MSW in tests, `page.route` in captures.
- Vitest + Testing Library + MSW with an injected fake scene; Playwright + axe for user-visible and routing behavior.
- This change archives only after `s1-04-web-authentication` (design D13).

## Context and references

- `openspec/changes/s1-04-web-authentication/` (spec `auth`, design D1 to D7) and `docs/adr/0001-web-session-identity-and-route-protection.md`.
- `openspec/changes/s1-04-web-user-administration/specs/auth/spec.md` ("Senha criada" notice, unchanged).
- Local study "tela-login-3d-plano" with decisions D1 to D16 and critiques F1 to F12, and the reference folder `distrilux-referencia` (prototype and captures), both kept outside the repository (D16).

## Pending decisions

None. Resolved by João on 2026-11-30:

- **P1. Reveal under a dark color scheme:** the flash still ends in `#F4F6FA` and fades into the dark page; dark mode of internal pages is kept.
- **P2. Limit for holding the reveal (D11):** the cover starts fading no later than 1,000 ms after the destination is placed.
- **D15 revised:** the cover fades for 330 ms starting at 420 ms, ending at 750 ms.
