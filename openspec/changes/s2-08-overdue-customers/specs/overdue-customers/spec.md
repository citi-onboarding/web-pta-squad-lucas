## Purpose

Defines observable user-facing behavior for listing, filtering, and inspecting customers with unpaid past-due receivables on the commercial dashboard.

## ADDED Requirements

### Requirement: Ranked overdue customers list and summary indicators

When an authorized user opens `/painel`, the system SHALL display the `"Clientes em atraso"` view containing summary totals (overdue customer count across portfolios, total overdue balance in BRL, and longest delay with customer name) and a table of overdue customers ordered from the largest delay in days to the smallest, showing customer name and code, seller name, overdue amount in BRL, and longest delay in days.

#### Scenario: Manager views overdue customers ordered from longest delay to shortest

- **WHEN** an authenticated `MANAGER` or `FINANCE` user opens `/painel` and overdue customers exist
- **THEN** the page displays the summary totals in BRL and lists the overdue customers from the largest number of days late to the smallest, showing each customer's name, ERP code, seller name, formatted BRL overdue total, and maximum days late

#### Scenario: Empty state is shown when no overdue customers exist

- **WHEN** an authenticated `MANAGER` or `FINANCE` user opens `/painel` and no customers have overdue receivables
- **THEN** the page informs the user that no customers currently have overdue titles

#### Scenario: Error state allows retrying when loading fails

- **WHEN** loading overdue customers fails with a server or network error
- **THEN** the page displays an alert with a retry action that re-requests the overdue customers list

### Requirement: Filtering overdue customers by seller portfolio and search query

The system SHALL allow authorized users to filter the overdue customers list by seller portfolio (`Todas as carteiras` or a specific seller) and by customer name or code search text.

#### Scenario: Selecting a seller portfolio shows only that seller's overdue customers

- **WHEN** an authorized user selects a specific seller in the portfolio selector
- **THEN** the system requests overdue customers for that seller portfolio and displays only the overdue customers belonging to that portfolio

#### Scenario: Searching by customer name or code narrows visible rows

- **WHEN** an authorized user types a customer name or code into the search field
- **THEN** only overdue customers matching that name or code remain visible in the table

### Requirement: Expandable overdue receivables detail per customer

The system SHALL allow clicking an overdue customer row to toggle a detail view listing that customer's individual overdue receivables with title identifier and installment, due date (`dd/MM/yyyy`), days late, and formatted BRL amount.

#### Scenario: Clicking a customer reveals their overdue receivables

- **WHEN** an authorized user clicks an overdue customer row in the table
- **THEN** the customer's individual overdue titles become visible, displaying each title's number and installment, formatted due date, days late, and BRL amount, and clicking the row again collapses the detail

### Requirement: Role restriction on `/painel`

The system SHALL allow only `MANAGER` and `FINANCE` users to access `/painel` and SHALL deny access to `SELLER` and `ADMIN` users.

#### Scenario: Seller user is denied access to the overdue customers dashboard

- **WHEN** an authenticated `SELLER` user navigates to `/painel`
- **THEN** the page displays `"Você não tem acesso a esta página"` without rendering overdue customer data
