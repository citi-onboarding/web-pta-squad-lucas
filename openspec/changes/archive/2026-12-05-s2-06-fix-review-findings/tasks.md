## 1. SDD

- [x] 1.1 Review the proposal, the design and the modified price review and submission state requirements.

## 2. Red

- [x] 2.1 Write the tests before production code in `src/app/order-send.test.tsx`: a rate-limited send, failed recoveries (rate limit and server error), an in-progress order with an available recovery, changed prices without readable details, an unreadable status outside the draft, the "Enviando" chip during a send, the "Erro de envio" chip for an unknown outcome without status, and a repeated refusal reason.
- [x] 2.2 Add a Playwright + axe scenario in `e2e/order-send.spec.ts` for the rate-limited send at 390 px.
- [x] 2.3 Run the focused tests and capture the failures before changing production code.

## 3. Green

- [x] 3.1 Implement the minimal changes in the order submission screens and failure helpers.
- [x] 3.2 Rerun the Red scenarios and the existing send tests.

## 4. Refactor

- [x] 4.1 Review the changed code for duplication and rerun the focused tests after any refactoring.

## 5. Consolidation

- [x] 5.1 Run format, verify, coverage, the build, the order send end-to-end scenarios and strict OpenSpec validation.
- [x] 5.2 Write `docs/changes/s2-06-fix-review-findings.md`.
- [x] 5.3 Synchronize the specification and archive after explicit approval.
