## Purpose

Let commercial dashboard viewers follow monthly revenue and inspect the seller and category detail behind a selected month.

## ADDED Requirements

### Requirement: Monthly evolution with prototype summary and chart

The commercial dashboard SHALL expose an enabled `Evolução mensal` tab to `MANAGER` and `FINANCE`. The view SHALL show the period returned by the API, a prior-year revenue total when available, the current year's total so far, and the best positive month. A cumulative year-to-date comparison SHALL use matching completed months when the earlier period has a nonzero total. Chart bars SHALL be ordered from January 2025 through the current month, use distinct shades for the current and previous years, and highlight the best month in amber. Each bar SHALL expose its month, year, and precise amount in BRL. Individual-month year-over-year comparisons are deferred.

#### Scenario: Open the tab as manager or finance

- **WHEN** a manager or finance user activates `Evolução mensal` and the API returns the series with a positive best month
- **THEN** the view shows the summary cards and chronological bars, including zero months, with the best month highlighted

#### Scenario: Seller cannot open the commercial dashboard

- **WHEN** a seller uses the navigation or opens `/painel` directly
- **THEN** the existing access guard prevents access to the monthly evolution view

#### Scenario: The monthly list cannot be loaded

- **WHEN** the series request fails
- **THEN** the tab shows an error and a retry action without replacing the missing values with invented amounts

### Requirement: Details for the selected month

Each month SHALL be selectable by pointer or keyboard, including months with zero billed revenue. The selected-month view SHALL show seller totals and a separate product category breakdown in BRL for that month. The category block SHALL explain that its figures come from stored order items, identify the use of portal orders from the cutoff onward, and give a clear message for partial or unavailable coverage. An unsuccessful detail request SHALL offer retry without substituting a different month's detail.

#### Scenario: Select a month with partial category coverage

- **WHEN** the user activates an October 2026 bar and its detail returns seller entries, category amounts, and `PARTIAL` coverage
- **THEN** the tab shows the selected month, seller and category entries, the order-item source, and a coverage warning
- **AND** the full selected-month revenue remains visible

#### Scenario: Select a month without order items

- **WHEN** the selected month returns `UNAVAILABLE` coverage
- **THEN** the category block explains that no eligible order items are available and the revenue and seller section still work

#### Scenario: Retry a failed selected month request

- **WHEN** the user changes selection and the requested detail fails to load
- **THEN** the error and retry apply to the newly selected month and do not show the previous selection's values

#### Scenario: Read and operate the chart on a narrow viewport

- **WHEN** the tab is open at 390 px and the user navigates the chart via keyboard
- **THEN** month controls can be focused and activated, and the chart can scroll inside its section without widening the page
