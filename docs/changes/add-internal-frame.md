---
change_id: add-internal-frame
date: 2026-12-02
status: in-progress
owners: [João]
tags: [web, auth, layout]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/add-internal-frame/
---

# Internal frame and light portal

## Objective

Bring the internal navigation in line with the approved preview without removing any working feature.

## Change made

The app composes a responsive side menu around every internal page and keeps the portal in a light theme. The demo mode of the same preview, first built as a separate `VITE_DEMO_MODE=true` bundle, was removed during the pull request review on 2026-12-02.

## Resulting behavior

- The internal frame shows the user's name and role, the entries for that role and the sign-out control. At widths up to 860 px, the menu sits above the content.
- Users, contracts and ERP synchronization keep their working pages. The ERP status strip is shown on internal pages.
- Pages without a feature display “Em construção”.
- There is no demonstration build and no sign-in without a password.
- "Sair" is disabled while the sign-out is pending, so a second click sends no second request and does not restart the cover.

## Impact

The API contract, role protection and session behavior are unchanged. There is no database migration, no new public setting and no new runtime dependency. Reverting the merge restores the previous layout.

## Validations executed

Before the removal (João, at `e838c2f`):

- Red: the frame tests failed before implementation. `pnpm verify`, `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e` passed afterwards.

After the removal (2026-12-02, Windows workstation):

- `pnpm typecheck` and `pnpm lint` passed.
- `pnpm test`: 461 of 462 tests in 58 files passed. The failure is `tests/generators/check-agent-skills.test.ts`, caused by an empty, untracked `.agents/skills/citi-doc-cliente/` folder on that workstation only; it is not part of the repository.
- `pnpm exec openspec validate --all --strict --no-interactive`: 7 passed, 0 failed.
- `pnpm build` produced the bundle; a search of `dist/` for the former demo markers found none. Vite still warns about the lazy 3D scene chunk exceeding 500 kB.
- `pnpm exec playwright test e2e/internal-frame.spec.ts e2e/auth.spec.ts`: 38 passed on headless Chromium, including axe at 390 px.
- Prettier passes on every changed file. `pnpm format:check` reports the whole working tree on that workstation because Git converts line endings to CRLF on checkout.
- Pull request review fix F-04: `src/app/sign-out.test.tsx › sends one sign-out request when Sair is clicked twice` failed with two requests before the fix and passes after it.
- Docker is not applicable because the change does not modify the Dockerfile, Nginx or the health file.

## Related artifacts

- [Proposal](../../openspec/changes/add-internal-frame/proposal.md)
- [Specifications](../../openspec/changes/add-internal-frame/specs/auth/spec.md)
- [Design](../../openspec/changes/add-internal-frame/design.md)
- [Tasks](../../openspec/changes/add-internal-frame/tasks.md)
- [ADR-0001](../adr/0001-web-session-identity-and-route-protection.md)

The internal frame is a local, reversible layout change and needs no ADR. With the demo removed, the build isolation decision that would have needed ADR-0006 no longer exists.

## Usage

Sign in with any role and open its pages.

## Implementation notes

Browser checks covered viewport sizes and automated accessibility rules. Physical phones, visible-window GPU performance and deployed HTTPS were not verified.

João approved one cycle with tests before code and no pauses between phases. The optional refactor was waived. The change remains active in OpenSpec until the earlier authentication changes are archived and the archive is explicitly approved.
