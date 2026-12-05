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

> **Draft.** The search is built; the customer card is not. Sections are completed during consolidation.

## Objective

Let sellers, the sales manager and finance find a customer and see whether a new order can be started and what is overdue.

## Change made

- New `customers` feature with the search, `customers-route.tsx`, mapped to `/clientes`.

## Resulting behavior

- `/clientes` searches customers as specified. Result links point to the card, which does not exist yet and shows the not-found page.

## Impact

- **Privacy:** the searched text, which can be a company name or a CNPJ, stays in the browser history and may reach a web server access log when an address with `?q=` is loaded directly.

## Validations executed

Cycle 1 only (Node 24, Windows), against a simulated API; see `tasks.md` 2.1 and 2.2.

## Related artifacts

- `openspec/changes/s2-02-web-customer-search/` (proposal, specification, design, tasks)

## Usage

Not applicable yet.

## Implementation notes

Not applicable yet.
