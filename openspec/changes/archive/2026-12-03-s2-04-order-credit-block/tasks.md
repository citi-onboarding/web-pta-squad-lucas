## 1. SDD

- [x] 1.1 Define the seller-facing decision and the handoff of the submission action to S2-06.
- [x] 1.2 Rebase onto the published S2-01 web (PR #16) with manager access and per-actor cache; review the backend contract.
- [x] 1.3 Rebase onto develop after the S2-01 merge, preserving the inactive-product behavior in the modified requirement.

## 2. Red

- [x] 2.1 Add Vitest and Testing Library scenarios to the draft suite with MSW responses for release at the limit, status precedence, the amount block and recovery through autosave, and manager and unassigned drafts.
- [x] 2.2 Cover decision refresh when reopening a draft, preservation of the last saved comparison when a save fails, and rejection of malformed decision responses.
- [x] 2.3 Add or extend the Playwright scenario at 390 px with the three decisions, keyboard and overflow checks, and axe coverage.
- [x] 2.4 Run the affected Vitest and Chromium cases and record the expected failures with the required credit feedback absent.

## 3. Green

- [x] 3.1 Validate the typed decision in the orders response decoder and show it beside the saved order total and available credit in reais.
- [x] 3.2 Refresh the decision using the existing successful save and reload flow, and repeat the scoped Vitest and Chromium cases.

## 4. Refactor

- [x] 4.1 Review the credit presentation and accessibility behavior. Apply only the approved refactor and repeat the affected tests.

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` including typecheck and lint, `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`, and strict OpenSpec validation.
- [x] 5.2 Verify the editor with the real local API and record the card GIF for release, amount block and status block.
- [x] 5.3 Write the change summary with the evidence, backend deployment order, and the S2-06 handoff.
