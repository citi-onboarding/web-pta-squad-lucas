# Capability: orders-tracking

## ADDED Requirements

### Requirement: Manager and finance view orders from all sellers on /pedidos

The web portal MUST render the tracked orders list at `/pedidos` and read-only order details at `/pedidos/:id` for `MANAGER` and `FINANCE` users, with the title `"Pedidos"`, a `"Vendedor"` column, and a `"Vendedor"` filter alongside customer and status filters.

#### Scenario: Manager views all orders and filters by seller, customer, and status

- **WHEN** an authenticated `MANAGER` visits `/pedidos`
- **THEN** the page heading MUST be `"Pedidos"`
- **AND** the table MUST display a `"Vendedor"` column showing each order's seller name (or a fallback when unassigned)
- **AND** selecting a seller in the `"Vendedor"` filter MUST send `sellerId` to `GET /api/v1/orders/mine` and update the URL query string.

#### Scenario: Finance views /pedidos and opens order detail in read-only mode

- **WHEN** an authenticated `FINANCE` user visits `/pedidos` and opens an order at `/pedidos/:id`
- **THEN** `/pedidos` MUST display the orders list with title `"Pedidos"`, `"Vendedor"` column, and `"Vendedor"` filter instead of a placeholder
- **AND** `/pedidos/:id` MUST render the order details without any create, edit, or send buttons.

#### Scenario: Seller keeps "Meus pedidos" without seller column or seller filter

- **WHEN** an authenticated `SELLER` visits `/pedidos`
- **THEN** the page heading MUST remain `"Meus pedidos"`
- **AND** the `"Vendedor"` column and `"Vendedor"` filter MUST NOT be shown.
