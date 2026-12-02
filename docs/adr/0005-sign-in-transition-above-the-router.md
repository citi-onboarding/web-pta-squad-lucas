---
title: ADR-0005
status: proposed
date: 2026-11-30
owners: [João]
tags: [web, auth, routing, webgl, dependencies, sprint-1]
supersedes: null
superseded_by: null
---

# 0005: Cover the sign-in transitions from above the router and load Three.js only for the sign-in scene

## Context

The approved sign-in connects a 3D plug and flashes the screen before showing the user's destination. The sign-in screen unmounts at that moment, and the destination's guard renders nothing until the server confirms the identity again, as ADR-0001 requires. An effect owned by the sign-in screen would therefore disappear and show a blank page. The scene also needs a 3D library the portal did not have, and the portal must keep working where 3D rendering is slow or missing. On the way back after "Sair", releasing and rebuilding the scene showed a light screen followed by a lesser, static picture before the 3D one.

## Decision

**Scope of approval.** João approved this for the change `redesign-auth-sign-in-experience` (design D1, D2, D5 to D8 and D16). The squad has not reviewed it, so this ADR stays `proposed` until accepted under `docs/adr/README.md`.

- A transition layer composed in `src/app`, beside the router, owns one decorative cover. It is hidden from assistive technology and never receives pointer events.
- Pages do not control the fade. The identity guard reports its first decision and the sign-in route reports that it shows the form with a painted illustration; the layer then fades, and in any case 1,000 ms after the destination was placed.
- After "Sair", the cover takes the tone of the stage, hides the page before identity is cleared, and waits for the painted illustration for at most 6,000 ms.
- The scene of a sign-in screen that was left is kept: at most one, off the document, where its frame loop stops. Only the return after "Sair" shows it again. Any other arrival disposes it and builds a new one, and a scene that lost its context is disposed.
- The cover never replaces route protection: ADR-0001 is unchanged and no internal content depends on the cover being there.
- Authentication never depends on the animation. Timers outside the render loop drive the sequence, and every missing or broken scene takes a path without it.
- `three` (pinned, plain, with no React renderer) belongs to `src/features/auth/scene`, is imported dynamically after the first paint and must stay out of the entry chunk. A static image is the fallback, and nothing stands in for the scene while it loads.

## Consequences

### Positive

- The reveal survives the route change without trusting cached identity.
- Sign-in works without WebGL2, with a failed download or a lost context.
- Pages outside sign-in do not download the 3D code.
- The return after "Sair" shows the same scene without building it again, and signing in no longer releases a WebGL context in the middle of the transition.

### Negative

- Every new kind of destination under the cover has to report its first decision, or the cover waits for the limit. The route error page does not report.
- A slow identity check shows an empty page after the limit.
- A new runtime dependency with a chunk of about 602 kB (153 kB gzip) must be updated and its lights rechecked on upgrades.
- Most of the scene cannot be tested in jsdom.
- Creating a WebGL context can delay the transition on slow rendering; measurements are in the change summary.
- One WebGL context, with its GPU memory and listeners, stays allocated while the user works. Its cost on phones is not measured.
- Signing out waits for the cover (340 ms) before identity is cleared on screen, although the server session has already ended.

## Alternatives considered

### Trust the freshly signed-in user for the first entry

It avoids the blank interval, but changes the identity rule of ADR-0001.

### Start the fade at a fixed time

It is simpler, but fades over a blank destination whenever the identity answer is slow.

### Release the scene with the sign-in screen

It holds no WebGL context while the user works, and was the earlier decision. It was dropped after previews: the return rebuilt the scene in front of the user.

### React Three Fiber

It gives a declarative scene, but meant rewriting the approved prototype and limited the React version.

## References

- [Change summary](../changes/redesign-auth-sign-in-experience.md)
- `openspec/changes/redesign-auth-sign-in-experience/design.md`
- [ADR-0001](0001-web-session-identity-and-route-protection.md)
