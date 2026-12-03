# Orders Specification

## Purpose

Let a seller find products, create or resume a saved order draft, and compare its total with the customer's available credit.

## Requirements

### Requirement: Choose or open a draft for a customer

The order builder SHALL require a seller session. Starting from a customer SHALL offer the seller their saved drafts for that customer, showing the order number, total and last update, and a way to create an independent empty draft. The seller SHALL be able to reopen a draft by its ID. Repeated attempts belonging to one creation action SHALL resolve to the same order. The builder SHALL open its editor when the order is still editable and explain why the editor is unavailable when access is lost or the order leaves `DRAFT`.

#### Scenario: Resume the selected draft

- **WHEN** a seller opens the builder for a customer with two drafts and chooses one
- **THEN** the selected draft opens with its own saved items, while the other draft remains available

#### Scenario: Start another draft and retry a failed request

- **WHEN** a seller chooses to create another draft and retries after an interrupted request
- **THEN** the same new draft is opened once and the previous drafts remain available

#### Scenario: Retry after losing access to the customer

- **WHEN** a seller retries a creation attempt and the API returns 404 after a portfolio change
- **THEN** the builder explains that the draft is unavailable and leaves the editor closed

#### Scenario: Retry a creation whose order is already being sent

- **WHEN** retrying creation returns the original order ID and loading its editor returns 409 because the order left `DRAFT`
- **THEN** the builder explains that the order is no longer editable and leaves its item controls unavailable

#### Scenario: Deny access to the builder

- **WHEN** a signed-in user whose role is not seller opens a builder URL directly
- **THEN** the draft editor is unavailable

### Requirement: Find products and edit valid quantities

The builder SHALL show active product search results with code, description, unit and list price. The seller SHALL be able to add or remove a product and edit its quantity to an integer greater than zero. Adding the same product again SHALL sum the quantity on the existing line. At 50 distinct products, adding a different product SHALL be blocked with a visible explanation.

#### Scenario: Add two quantities of the same product

- **WHEN** the seller adds a product with quantity 2 and then adds it again with quantity 3
- **THEN** a single line shows quantity 5 and its updated subtotal

#### Scenario: Reject invalid quantity or excessive distinct products

- **WHEN** a seller submits a zero, negative or fractional quantity, or selects a 51st distinct product
- **THEN** the attempted change is rejected with an explanation and the saved draft is unchanged

#### Scenario: Search active products

- **WHEN** a seller searches by product code or description
- **THEN** the matching active products appear with their code, description, unit and list price

### Requirement: Save changes and show the credit comparison

The builder SHALL save valid changes automatically and show whether a change is saved or needs another attempt. It SHALL show the saved unit price and the current subtotal, total and available credit in reais, with a visible and accessible indication when the total exceeds the available amount. A save conflict or failure SHALL be shown to the seller. The builder SHALL work at 390 px without horizontal scrolling.

#### Scenario: Reopen a saved draft

- **WHEN** the seller makes a valid change, sees it saved, leaves the page and reopens its URL
- **THEN** the draft displays the saved quantities, prices and total

#### Scenario: Cross the available credit

- **WHEN** a valid quantity change results in a total greater than the available credit
- **THEN** the updated total and available credit remain visible and the difference is flagged without blocking the save

#### Scenario: Save fails

- **WHEN** an item save fails while the seller is editing
- **THEN** the editor shows the failure, keeps the pending edit visible and offers to retry when the failure is transient

#### Scenario: Use the builder on a narrow screen

- **WHEN** the builder opens at 390 px
- **THEN** the product search, item controls and credit comparison are usable without horizontal page scrolling
