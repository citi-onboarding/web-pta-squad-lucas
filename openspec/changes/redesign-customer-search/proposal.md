## Why

The customer search and card (`s2-02-web-customer-search`) were delivered by the other squad in a plain look. In the web redesign approved by João on 2026-12-06 they took the portal identity: a framed search, a results table whose rows open the card, a faster response while typing, and a card with a navy header, a unified credit section, the overdue total and the risk note. This change specifies those differences.

## What Changes

- **Search (BREAKING for timing and copy):** subtitle, "Consulta de clientes" section, placeholder and "Limpar busca"; the pause before searching drops from 300 to 120 ms; the screen opens with the list of the reader's customers (requested by Lucas after the first delivery), and a single character keeps what is on screen and shows the 2-character hint.
- **Search from one character:** the minimum of 2 characters is removed; a single character is searched, and the hint "Digite pelo menos 2 caracteres." is gone. This follows the backend, which now accepts `q` of 1 character for the name, the code and the CNPJ. The triage customer search is not changed.
- **Results (BREAKING for layout):** code under the name instead of its own column, status with a dot, chevron, whole row clickable, count in the section header.
- **States:** placeholder rows while searching; the retry keeps its turning indicator (João, 2026-12-06).
- **Card (BREAKING for headings):** navy header with name, code, segment, status and "Novo pedido" with its reason; credit section renamed "Situação de crédito" with "Sem limite de crédito cadastrado." when there is no limit; CNPJ, city and seller below it; overdue titles with their count and a "Total vencido" row; risk section with the note that a missing evaluation is not a low risk.

### In scope

`/clientes` and `/clientes/:id` for `SELLER`, `MANAGER` and `FINANCE`: texts, layout-level behaviour, timing, states.

### Out of scope

- The churn risk evaluation itself (F27): the section stays reserved.
- Accent-insensitive search, pagination, more than 20 results: backend rules unchanged.
- The order builder reached from "Novo pedido" (`redesign-order-builder`).
- Backend and API contract changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customers`: modifies "Search as the person types", "Search results", "Search states", "Search failures", "Card identity", "Credit block", "Overdue receivables" and "Reserved risk space" (`s2-02-web-customer-search`). The capability has no consolidated spec yet; see design D4.

## Impact

- **Business:** results follow the typing more closely and the card reads as one credit situation, with the overdue total that finance and sellers look for.
- **Security:** no change; the seller information stays limited to `MANAGER` and `FINANCE`, refused answers still clear earlier data and server text is never shown.
- **API contract:** unchanged. The shorter pause can send more search requests while a person types; the previous request is still cancelled.
- **Code:** `src/features/customers` (search page, field, results, count, card blocks, texts, search rules; `card-section`, `card-surface`, `labeled-value`, `scrollable-table` removed), `src/shared/components/request-failure.tsx` (turning indicator), tests and e2e of customers.
