## 1. SDD

- [x] 1.1 Confirm the backend S2-01 contract and order action area with the incoming S2-04 owner. Run `openspec validate s2-01-order-builder --strict`.
- [ ] 1.2 Confirm the entry URL with S2-02 and the action area with S2-06.

## 2. Red

- [x] 2.1 Write failing route and feature tests for seller access, draft selection, independent creation, duplicate submission and a retried creation request.
- [x] 2.2 Write failing tests for product search, quantity validation, merging, 50 distinct items, removals, autosave ordering, retry, and credit updates. Add Playwright and axe coverage for the visible draft flow, reopening and the 390 px layout.
- [x] 2.3 Extend the retry tests for a creation replay returning `404` and for an authorized replay returning an ID whose editor read returns `409`.
- [x] 2.4 Run the narrowest new tests, record the expected failures and obtain confirmation for Green.

## 3. Green

- [x] 3.1 Implement the protected entry and editor routes, the order queries and the injected, response-validated API calls.
- [x] 3.2 Implement the selector, item editor, autosave status, credit comparison, and the area reserved for S2-04 and S2-06.
- [x] 3.3 Run the tests from Red, report the result and obtain the owner's decision on Refactor.

## 4. Refactor

- [x] 4.1 Review the diff for simpler state ownership, route boundaries or duplicated formatting. The owner waived a separate production refactor and approved consolidation.

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, `pnpm build` and strict OpenSpec validation.
- [x] 5.2 Verify the draft flow with the backend and linked test customers, capture the card's GIF evidence, and write the change summary with the backend ADR reference.
