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

> **Draft.** Only the first tests are written. Sections are completed during consolidation.

## Objective

Let sellers, the sales manager and finance find a customer and see whether a new order can be started and what is overdue.

## Change made

Not applicable yet: no production code has been written.

## Resulting behavior

Not applicable yet.

## Impact

- **Privacy:** the searched text, which can be a company name or a CNPJ, stays in the browser history and may reach a web server access log when an address with `?q=` is loaded directly.

## Validations executed

Red of cycle 1 only (Node 24, Windows): 27 tests fail because the search does not exist; see `tasks.md` 2.1.

## Related artifacts

- `openspec/changes/s2-02-web-customer-search/` (proposal, specification, design, tasks)

## Usage

Not applicable yet.

## Implementation notes

Not applicable yet.
