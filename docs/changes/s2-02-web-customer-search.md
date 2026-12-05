---
change_id: s2-02-web-customer-search
date: 2026-12-04
status: in-progress
owners: [Benjamim Bahia]
tags: [customers, clientes, f04, s2-02]
related_adrs: []
openspec_change: openspec/changes/s2-02-web-customer-search/
---

# Customer search and customer card

> **Draft.** The search and the card are built; consolidation is pending. Sections are completed during consolidation.

## Objective

Let sellers, the sales manager and finance find a customer and see whether a new order can be started and what is overdue.

## Change made

- New `customers` feature with the search, `customers-route.tsx`, mapped to `/clientes`.
- The customer card, `customer-detail-route.tsx` and the `/clientes/:id` route.

## Resulting behavior

- `/clientes` searches customers as specified. A result opens the card, which is requested again on every opening and leads to a new order when the server allows it.

## Impact

- **Privacy:** the searched text, which can be a company name or a CNPJ, stays in the browser history and may reach a web server access log when an address with `?q=` is loaded directly.

## Validations executed

Cycles 1 and 2 (Node 24, Windows), against a simulated API; see `tasks.md` sections 2 and 3.

## Related artifacts

- `openspec/changes/s2-02-web-customer-search/` (proposal, specification, design, tasks)

## Usage

Not applicable yet.

## Implementation notes

Not applicable yet.
