## 1. SDD

- [x] 1.1 Review the proposal, regression scenario and implementation scope.

## 2. Red

- [x] 2.1 Add a reload regression in `src/app/order-send.test.tsx` and a Playwright scenario with axe in `e2e/order-send.spec.ts`. Observe progress for `SEND_ERROR` with `nextAction: wait`, then the recovery result without a new POST.
- [x] 2.2 Capture the failing behavior before changing production code.

## 3. Green

- [x] 3.1 Show progress and poll while the API reports a wait action. Rerun the Red scenarios.

## 4. Refactor

- [x] 4.1 Review the changed code for unnecessary branching and rerun the focused tests after any refactoring.

## 5. Consolidation

- [x] 5.1 Run format, verify, coverage, strict OpenSpec validation, build and the E2E gate.
- [x] 5.2 Write the change summary and refresh the S2-06 PR evidence.
- [x] 5.3 Synchronize the specification and archive after approval.
