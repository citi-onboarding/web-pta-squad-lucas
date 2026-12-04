---
change_id: flag-inactive-draft-products
date: 2026-12-03
status: in-progress
owners: [Lucas]
tags: [orders, drafts, products, rn-04]
related_adrs: []
openspec_change: openspec/changes/archive/2026-12-03-flag-inactive-draft-products/
---

# Flag inactive products in order drafts

## Objective

Let a seller or manager unblock a draft that holds a product deactivated in the
ERP, by showing which line is inactive and why the save is refused (RN-04).

## Change made

Editable draft lines carry the `product.active` value returned by the draft
detail. Lines added from product search are active, because search returns only
active products. A save refused with the
`urn:distrilux:problem:invalid-draft-product` type maps to its own message next
to the other problem-type messages. The unavailable-draft message no longer
mentions a portfolio, because managers have none.

## Resulting behavior

- A saved line whose product is inactive shows "Produto inativo no ERP. Remova
  este item para salvar o pedido." The line stays removable, and removing it
  saves the remaining items.
- A save refused because of an inactive or missing product shows "Há um produto
  inativo no pedido. Remova os itens marcados como inativos para salvar.",
  keeps the pending edit visible and offers no retry of the same items.
- An unavailable draft shows "Este rascunho está indisponível ou você não tem
  mais acesso a ele."

## Impact

No API change: the web reads fields and problem types the API already
provides. No new dependencies or environment variables.

## Validations executed

- `pnpm exec openspec validate flag-inactive-draft-products --strict --no-interactive`: valid.
- Red: `src/app/order-drafts.test.tsx` reported 3 expected failures and 33
  passes.
- Green and Refactor: order route and feature tests passed 37 of 37.
- `pnpm exec prettier --check . --end-of-line auto`: all files formatted. Plain
  `pnpm format:check` differs on this Windows working copy only because of CRLF.
- `pnpm verify`: 519 tests in 64 files, 10 strict OpenSpec validations,
  typecheck and lint passed.
- `pnpm test:coverage -- --maxWorkers=2`: 519 of 519 passed within the
  configured thresholds. With the default workers, three unrelated tests timed
  out under load and passed when run alone.
- `pnpm build`: passed.
- `pnpm exec playwright test e2e/order-drafts.spec.ts --project=chromium`: 3
  of 3 passed, including the new inactive-product scenario with axe at 390 px.

## Related artifacts

- Proposal: `openspec/changes/archive/2026-12-03-flag-inactive-draft-products/proposal.md`
- Design: `openspec/changes/archive/2026-12-03-flag-inactive-draft-products/design.md`
- Specification: `openspec/changes/archive/2026-12-03-flag-inactive-draft-products/specs/orders/spec.md`
- Tasks: `openspec/changes/archive/2026-12-03-flag-inactive-draft-products/tasks.md`
- ADR: Not applicable, the change is local and reversible.

## Usage

Not applicable. The order editor applies the behavior when a draft holds an
inactive product.

## Implementation notes

- A product deactivated while the editor is open is flagged only after the
  draft is reopened; until then, the save refusal message explains the cause.
