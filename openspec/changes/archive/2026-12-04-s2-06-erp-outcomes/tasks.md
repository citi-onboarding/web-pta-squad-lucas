## 1. SDD

- [x] 1.1 Confirm the refusal reasons, the status vocabulary and the retry outcomes against the backend change.
- [x] 1.2 Review the proposed Portuguese wording for refusals and the retry note with the product owner.

## 2. Red

- [x] 2.1 Write the tests with Vitest, Testing Library and MSW, using MSW only for HTTP. Cover the status chip for sending, sent and every send error, the retry note for `retry-send` only, and the uncertain message for `reconcile`.
- [x] 2.2 Write tests for `order-erp-refused` with each reason code, product descriptions found by `productId`, the unknown product fallback, the closing sentence, the schema requiring a nonempty list of known, unique reasons, and no raw ERP text.
- [x] 2.3 Write tests for the refusal persisting after a reload from the status `outcome`, and clearing after an edit.
- [x] 2.4 Write tests for “Tentar de novo” after an uncertain result ending in sent, refused, price review and another error.
- [x] 2.5 Add or update the Playwright and axe flow for the chip, the retry note, the refusal reasons and recovery, including 390 px and keyboard use.
- [x] 2.6 Run the focused tests, report the expected failures and obtain confirmation to start Green.

## 3. Green

- [x] 3.1 Extend the Zod schemas for refusal reasons and the refusal outcome.
- [x] 3.2 Add the status chip, the retry note and the reasoned refusal notice with the minimal changes needed.
- [x] 3.3 Pass the focused tests, review the Green diff and obtain confirmation for the Refactor checkpoint.

## 4. Refactor

- [x] 4.1 Review the separation of rendering, validation and request coordination. Apply any accepted behavior-preserving improvement and rerun the affected tests.

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e`. Record the typecheck and `pnpm exec openspec validate s2-06-erp-outcomes --strict` results.
- [x] 5.2 Write `docs/changes/s2-06-erp-outcomes.md` from `docs/templates/change.md` and evaluate whether an ADR is needed.
- [x] 5.3 Record the GIF as evidence for the card, using the backend with a simulated ERP and no “Status da sincronização indisponível” notice. Show a sent order with its status, the ERP down state, “Tentar de novo” and success, a refusal with its reason, and a price change.
- [x] 5.4 Follow the spec synchronization and archive checkpoints, with explicit confirmation immediately before archiving.
