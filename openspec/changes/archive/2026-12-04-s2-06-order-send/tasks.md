## 1. SDD

- [x] 1.1 Define the builder's submission, price review, outcome and recovery behavior.
- [x] 1.2 Review the draft revision, status and Problem Details contracts against the backend design.

## 2. Red

- [x] 2.1 Write endpoint and builder tests with Vitest, Testing Library and MSW for submission readiness, duplicate activation, typed responses, credit and item refusals, and session-scoped access.
- [x] 2.2 Write tests for persisted price review, equal-total changes, explicit confirmation, stale review and returning to the draft.
- [x] 2.3 Write tests for status reads after a timeout or reload, sent amounts and number, conditional recovery actions and stopping after access loss.
- [x] 2.4 Add a Playwright and axe flow for keyboard submission and price review at 390 px, recovery and the successful result.
- [x] 2.5 Run focused tests, report the expected failures and obtain confirmation to start Green.

## 3. Green

- [x] 3.1 Add Zod-validated endpoints, session-scoped status queries and the explicit submit and recovery mutation.
- [x] 3.2 Integrate the send action, price review and credit or item conflicts with the saved draft and autosave state.
- [x] 3.3 Show submission progress, uncertainty, ERP acceptance and differing totals. Restore status after timeout or reload and pass the focused tests.
- [x] 3.4 Review the Green diff and obtain confirmation for the Refactor checkpoint.

## 4. Refactor

- [x] 4.1 Review the separation of rendering, validation and request coordination. Apply any accepted behavior-preserving improvements and rerun affected tests.

## 5. ERP contract alignment

- [x] 5.1 Record the ERP owner decisions in the proposal, specs and design.
- [x] 5.2 Write Red tests for the final ERP amount on sent orders and the updated history response.
- [x] 5.3 Show the authoritative ERP amount and validate discrepancy entries, then repeat the focused tests.
- [x] 5.4 Review the contract adjustment and record the TDD checkpoints.

## 6. Consolidation

- [x] 6.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e`. Record the typecheck and strict OpenSpec validation results.
- [x] 6.2 Verify the web against the actual backend with a simulated ERP and capture the GIF showing success and error or recovery states.
- [x] 6.3 Verify the merged S2-04 base when available, write the change summary, reference the backend ADR and follow the spec synchronization and archive checkpoints.
