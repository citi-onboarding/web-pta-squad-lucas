## Context

`CreditSummary` words the saved decision; the editor reserves a place for submission actions. See proposal.md.

## Goals / Non-Goals

**Goals:** the card's "button or reason" block.

**Non-Goals:** submission (S2-06).

## Decisions

- `credit-status.tsx` replaces `credit-summary.tsx` and holds the saved amounts, the decision, the button and the check result. The rename happens in Green; the tests are behavioral and do not import the file.
- A draft without items has nothing to send, so no action is offered although the credit rule allows a zero total.
- An ERP amount block hides the synchronized available credit, which would contradict the ERP limit beside it. A status block gives no amounts, so nothing contradicts and the value stays.
- The check runs on activation only and its result is not cached, so it cannot be shown for a later draft state.
- The response is validated with Zod; an invalid one counts as unavailable.

## Risks / Trade-offs

- The ERP check can take long with retries; the progress state covers it.
