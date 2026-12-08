---
title: ADR-0007
status: proposed
date: 2026-12-07
owners: [João]
tags: [web, theme, styles, accessibility, redesign]
supersedes: null
superseded_by: null
---

# 0007: Offer a dark appearance only inside the internal frame, through semantic tokens set before the first paint

## Context

The web redesign approved by João on 2026-12-06 adds an optional dark appearance, the "Modo escuro" switch in the menu. Three forces shape how it can be built:

- The portal must stay light unless the person chooses otherwise (requirement "Light portal" of `add-internal-frame`). The sign-in screen with its 3D scene (ADR-0005), the password creation screen and the whole-page state screens are designed for the light look only.
- Every feature paints its own surfaces, texts and borders. Before the redesign many of them used fixed utilities such as `bg-white`, which a dark appearance cannot redefine.
- The page is rendered by React after the bundle loads. A choice applied from React would show a light flash on every reload for someone who chose dark.

The decision crosses every feature, the shared components, `index.html` and the global stylesheet, and it fixes a rule that future screens must follow.

## Decision

**Scope of approval.** João approved this for the change `redesign-app-shell` (design D5 and D5a). The squad has not reviewed it, so this ADR stays `proposed` until accepted under `docs/adr/README.md`.

- Colours are semantic tokens declared with `@theme` in `src/shared/styles/globals.css` (`surface-card`, `surface-page`, `surface-hover`, `action`, `bar`, text and border tokens, and others). Components use these tokens, never fixed light colours such as `bg-white`.
- The dark values are redefined only under `:root[data-theme="dark"] .shell`. Anything rendered outside `.shell` (sign-in, password creation, `StatePage`) stays light by construction, whatever the stored choice.
- A small synchronous script in `index.html` reads `localStorage["distrilux.theme"]` and sets `data-theme` on the root element before the first paint. React (`useTheme`) only follows and updates that attribute.
- The only stored values are the appearance choice and the menu state. No credential or personal data is written to browser storage by this decision.
- The pointer highlight is the single token `--color-surface-hover` in both appearances.
- Every internal page must pass the automated contrast scan in both appearances. A new screen inside the frame therefore uses the tokens from the start.

## Consequences

### Positive

- One switch changes every internal page, and a new feature gets the dark appearance for free by using the tokens.
- Screens outside the frame cannot turn dark by accident, so the sign-in scene of ADR-0005 keeps its tuned lighting.
- No light flash on reload for someone who chose dark.

### Negative

- Every feature carries a rule: no fixed light colours inside the frame. A fixed colour shows up only as a contrast failure in the dark scan, so the e2e scans in both appearances become part of the definition of done for any new screen.
- The inline script in `index.html` is code outside the bundle. It must stay tiny, and a future Content Security Policy has to allow it by hash.
- The `@theme` tokens (not `inline`) make Tailwind emit CSS variables for every colour, which is slightly more CSS than fixed values.

## Alternatives considered

### Follow `prefers-color-scheme`

Rejected: the portal must stay light unless the person chooses dark ("Light portal"). An operating system preference is not that choice.

### A theme provider in React

Rejected: the choice would apply only after the bundle runs, with a light flash before it on every reload.

### Tailwind `dark:` variants on every element

Rejected: the variants are not scoped to the frame, so the sign-in and password screens would also turn dark. Every element would also need two sets of classes instead of one token.

## References

- OpenSpec change `redesign-app-shell` (design D5, D5a and D10; requirement on the dark appearance)
- `docs/changes/redesign-app-shell.md`
- ADR-0001 (route protection, unchanged) and ADR-0005 (sign-in transitions, unchanged)
