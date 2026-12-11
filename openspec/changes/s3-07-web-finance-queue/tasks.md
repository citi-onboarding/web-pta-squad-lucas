## 1. SDD

- [x] 1.1 Write proposal, specs and design
- [x] 1.2 Validate with `openspec validate s3-07-web-finance-queue --strict`

## 2. Red

- [x] 2.1 Developer writes route tests for the finance queue page (list, empty, failure, approve, reject, conflict) with MSW
- [x] 2.2 Developer writes builder tests for the forward (offered, not offered for inactive, blank justification, success navigation, conflict)
- [x] 2.3 Developer writes My orders tests for the finance history steps, justification and rejection reason
- [x] 2.4 Run the tests and confirm they fail

## 3. Green

- [x] 3.1 Add the finance-queue feature (types, endpoints, queries, page) and its route
- [x] 3.2 Add the forward action to the builder
- [x] 3.3 Add the finance fields and history texts to My orders

## 4. Refactor

- [x] 4.1 Simplify without changing behavior (dispensed: the new code is already small)

## 5. Consolidation

- [x] 5.1 Add a Playwright + axe check for the finance queue page
- [x] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e`
- [x] 5.3 Write `docs/changes/s3-07-web-finance-queue.md` and evaluate an ADR

## 6. Forward with the synchronized block (found in the demonstration)

- [x] 6.1 Update the spec and design (D1b)
- [x] 6.2 Red: builder tests for the synchronized block and the 503 answer
- [x] 6.3 Green: offer the forward for the synchronized block and explain the 503
- [x] 6.4 Run the gates again and update the change document

## 7. PR review fixes (correcao-pr, 11/12)

- [x] 7.1 Update the specs and design (D6)
- [x] 7.2 Red: forward dialog locked while pending, 30 s timeout, price confirmation, `order-price-changed`, `order-draft-changed` re-read, `order-not-forwardable` and unknown result re-read (detail when no longer a draft), 401
- [x] 7.3 Red: rejection dialog locked while pending, rejection message with the seller name and "O vendedor", 409 on rejection, `DRAFT` approval result, approval confirmed twice, 401 on the queue, invalid `forwardedAt`
- [x] 7.4 Green: implement the fixes
- [x] 7.5 Refactor if needed; e2e of the builder and the queue with axe; run the gates and update the change document

## 8. Only finance resends an approved order (Lucas, 11/12)

- [x] 8.1 Update the specs and design (D7)
- [x] 8.2 Red: queue tests for approved entries ("Erro de envio", "Enviando ao ERP", "Tentar de novo" instead of the decisions, missing status read as waiting), the retry (single request, send screen, `409`), the send screen retry and its new text
- [x] 8.3 Red: seller send screen tests for an approved order (message, no retry, `409 order-finance-resend` re-read) and for an unapproved one (retry kept)
- [x] 8.4 Green: queue entry and send result schemas, queue labels and retry, send screen retry and text, seller message
- [x] 8.5 Refactor if needed; e2e of the queue retry with axe; run the gates and update the change document
