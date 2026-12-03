## 1. SDD

- [x] 1.1 Record the inactive-line flag, the specific refusal message and the role-neutral unavailable message.
- [x] 1.2 Validate the change strictly before starting Red.

## 2. Red

- [x] 2.1 Write the tests: an inactive saved line is flagged and removable, a save refused with `invalid-draft-product` shows its own message without retry, and the unavailable message does not mention a portfolio.
- [x] 2.2 Run the focused tests and record the expected failures. Three cases failed on their text assertions (inactive line flag, inactive-product refusal, portfolio wording); 33 passed.

## 3. Green

- [x] 3.1 Carry product activity on draft lines and flag inactive lines.
- [x] 3.2 Map the inactive-product refusal and the neutral unavailable message.
- [x] 3.3 Rerun the focused tests and report the results. The order route and feature tests passed 37 of 37.

## 4. Refactor

- [x] 4.1 Review the failure mapping and line rendering while keeping the tests green. Moved the save refusal text to the failure mapping; 37 of 37 passed.

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, the order e2e scenarios and strict OpenSpec validation.
- [x] 5.2 Write the change summary.
