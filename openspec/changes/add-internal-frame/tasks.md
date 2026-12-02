## Process

João authorized on 2026-11-30 a single cycle for this change: tests are written first and seen failing, with no pause between Red, Green and Refactor, and the optional refactor waived. This departs from the phase confirmation rule of `AGENTS.md` and is declared in the pull request.

## 1. SDD

- [x] 1.1 Write the task, proposal, delta spec, design and tasks

## 2. Red

- [x] 2.1 The developer writes the tests: frame, under-construction pages, working features and ERP strip, light portal, and Playwright with axe for the frame at 390 px; run them and record the failures

## 3. Green

- [x] 3.1 Frame, under-construction page and light theme

## 4. Refactor

- [x] 4.1 Optional refactor waived with João's authorization

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, strict OpenSpec validation, skills check), `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/add-internal-frame.md`
- [ ] 5.3 Archive only after the earlier `auth` changes are archived and with explicit confirmation immediately before the move

## 6. Demo mode removal (pull request review, 2026-12-02)

- [x] 6.1 Remove the demo requirements, decisions and ADR-0006 reference from this change
- [x] 6.2 Remove the demo code, its tests, the bundle check, the CI step, the Playwright demo server, `VITE_DEMO_MODE` and the `dist-demo` ignores
- [x] 6.3 Run `pnpm format:check`, `pnpm verify`, `pnpm build` and `pnpm test:e2e`, and update `docs/changes/add-internal-frame.md`

## 7. Pull request review fix (2026-12-02)

Found by the pull request review (F-04). Red and Green were run as separate phases with confirmation.

- [x] 7.1 Red: a test that clicks "Sair" twice (`src/app/sign-out.test.tsx`); it failed with two sign-out requests
- [x] 7.2 Green: "Sair" is disabled while the sign-out is pending, which lasts until the cover hides the page and the data is cleared
- [x] 7.3 Refactor review: skipped; the change is one attribute
- [x] 7.4 Run typecheck, lint, the tests and the frame end-to-end tests, and update `docs/changes/add-internal-frame.md`
