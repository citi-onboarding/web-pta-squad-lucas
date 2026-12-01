---
change_id: add-internal-frame-and-demo-mode
date: 2026-12-01
status: in-progress
owners: [João]
tags: [web, auth, layout, demo]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/add-internal-frame-and-demo-mode/
---

# Internal frame, light portal and build-time demo mode

## Objective

Bring the internal navigation in line with the approved preview and make the portal demonstrable without an API or real accounts.

## Change made

The app composes a responsive side menu and keeps the portal in a light theme. A separate demonstration build loads an in-memory API adapter at startup through a conditional import resolved by Vite at build time.

## Resulting behavior

- The internal frame shows the user's name and role, the entries for that role and the sign-out control. At widths up to 860 px, the menu sits above the content.
- In the real portal, users, contracts and ERP synchronization keep their working pages. The ERP status strip is shown on internal pages.
- Pages without a feature display “Em construção”.
- In the demo, the sign-in switch reveals four fictitious people. Choosing one uses the sign-in transition and opens that role's destination. The simulated session survives a reload of the tab and ends on sign-out.
- All internal demo pages show “Em construção” and a demonstration notice. The demo sends no requests to the API.

## Impact

The API contract, role protection and real session behavior are unchanged. There is no database migration or new runtime dependency. Serve the demonstration build separately with the public `VITE_DEMO_MODE=true` setting. Leave the setting off in the real portal. Reverting the merge restores the previous layout and build behavior.

## Validations executed

- Red: `pnpm exec vitest run src/app/internal-frame src/app/load-demo src/app/demo-mode tests/scripts` recorded 27 expected failures and 9 passing tests before implementation. The targeted Playwright run also exercised the absent frame and demo controls before Green.
- `pnpm format:check` returned “All matched files use Prettier code style!” in the worktree.
- `pnpm verify` passed typecheck, lint, 486 tests in 61 files, 7 strict OpenSpec validations and the agent skills check.
- `pnpm test:coverage` passed 486 tests in 61 files and reported 69.24% line coverage across the project.
- `pnpm build` produced the normal bundle. Vite warned about the lazy 3D scene chunk exceeding 500 kB before compression.
- `pnpm exec openspec validate add-internal-frame-and-demo-mode --strict` returned “Change 'add-internal-frame-and-demo-mode' is valid”.
- `pnpm check:demo-free` returned “dist: no demo content”.
- `pnpm test:e2e` passed 97 tests on headless Chromium, including axe checks for the two builds. Tests of the regular portal used a simulated API.
- `node scripts/check-demo-bundle.mjs dist-demo --expect-demo` found all nine markers in the demonstration bundle built by Playwright.
- Captures of the four internal demo destinations match the approved preview pixel for pixel at 1440 and 390 px. The login captures show a mean RGB difference below 0.5 on a 0–255 scale. The comparison run recorded zero API requests from the demo.
- Docker is not applicable because the change does not modify the Dockerfile, Nginx or the health file.

## Related artifacts

- [Proposal](../../openspec/changes/add-internal-frame-and-demo-mode/proposal.md)
- [Specifications](../../openspec/changes/add-internal-frame-and-demo-mode/specs/auth/spec.md)
- [Design](../../openspec/changes/add-internal-frame-and-demo-mode/design.md)
- [Tasks](../../openspec/changes/add-internal-frame-and-demo-mode/tasks.md)
- [ADR-0001](../adr/0001-web-session-identity-and-route-protection.md)

The internal frame is a local, reversible layout change. Build isolation changes how the application composes the API client and initiates a session across the entire portal. This warrants ADR-0006, identified in design decision E5 and pending author confirmation.

## Usage

Run `VITE_DEMO_MODE=true pnpm build` and serve the output on the demonstration origin. Open `/entrar`, enable “Modo demonstração” and choose a role.

## Implementation notes

The demonstration build is a client-side simulation. Browser checks covered viewport sizes and automated accessibility rules. Physical phones, visible-window GPU performance and deployed HTTPS were not verified.

João approved one cycle with tests before code and no pauses between phases. The optional refactor was waived. The change remains active in OpenSpec until the earlier authentication changes are archived and the archive is explicitly approved.
