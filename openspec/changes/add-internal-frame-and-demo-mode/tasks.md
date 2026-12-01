## Process

João authorized on 2026-11-30 a single cycle for this change: tests are written first and seen failing, with no pause between Red, Green and Refactor, and the optional refactor waived. This departs from the phase confirmation rule of `AGENTS.md` and is declared in the pull request.

## 1. SDD

- [x] 1.1 Write the task, proposal, delta spec, design and tasks

## 2. Red

- [x] 2.1 The developer writes the tests: frame, under-construction pages, working features and ERP strip, light portal, demo mode in the application (no request to the API), literal gating of the demo, the bundle check, and Playwright with axe for the frame at 390 px and for a demo build; run them and record the failures

## 3. Green

- [x] 3.1 Frame, under-construction page and light theme
- [x] 3.2 Demo mode loaded only by the build setting, bundle check, CI step, `.env.example` and README

## 4. Refactor

- [x] 4.1 Optional refactor waived with João's authorization

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, strict OpenSpec validation, skills check), `pnpm test:coverage`, `pnpm build`, the demo bundle check and `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/add-internal-frame-and-demo-mode.md`
- [ ] 5.3 Record the build isolation decision in ADR-0006 after author confirmation
- [ ] 5.4 Archive only after the earlier `auth` changes are archived and with explicit confirmation immediately before the move
