## MODIFIED Requirements

### Requirement: Find products and edit valid quantities

The builder SHALL show active product search results with code, description, unit and list price. Authorized sellers and managers SHALL be able to add or remove a product and edit its quantity to an integer greater than zero. Adding the same product again SHALL sum the quantity on the existing line. At 50 distinct products, adding a different product SHALL be blocked with a visible explanation. A saved line whose product is no longer active SHALL be flagged with an explanation that it must be removed before the draft can be saved, and SHALL remain removable.

#### Scenario: Add two quantities of the same product

- **WHEN** an authorized actor adds a product with quantity 2 and then adds it again with quantity 3
- **THEN** a single line shows quantity 5 and its updated subtotal

#### Scenario: Reject invalid quantity or excessive distinct products

- **WHEN** an authorized actor submits a zero, negative or fractional quantity, or selects a 51st distinct product
- **THEN** the attempted change is rejected with an explanation and the saved draft is unchanged

#### Scenario: Search active products

- **WHEN** a seller or manager searches by product code or description
- **THEN** the matching active products appear with their code, description, unit and list price

#### Scenario: Flag a product that became inactive

- **WHEN** an authorized actor opens a draft with a line whose product is inactive
- **THEN** that line is flagged as inactive with the instruction to remove it, the other lines are not flagged, and removing the flagged line saves the remaining items

### Requirement: Save changes and show the credit comparison

The builder SHALL save valid changes automatically and show whether a change is saved or needs another attempt. It SHALL show the saved unit price and the current subtotal, total and available credit in reais, with a visible and accessible indication when the total exceeds the available amount. A save conflict or failure SHALL be shown to the user. A save refused because a product is missing or inactive SHALL be explained as such, without displaying server text. The builder SHALL work at 390 px without horizontal scrolling.

#### Scenario: Reopen a saved draft

- **WHEN** an authorized actor makes a valid change, sees it saved, leaves the page and reopens its URL
- **THEN** the draft displays the saved quantities, prices and total

#### Scenario: Cross the available credit

- **WHEN** a valid quantity change results in a total greater than the available credit
- **THEN** the updated total and available credit remain visible and the difference is flagged without blocking the save

#### Scenario: Save fails

- **WHEN** an item save fails while an authorized actor is editing
- **THEN** the editor shows the failure, keeps the pending edit visible and offers to retry when the failure is transient

#### Scenario: Save refused for an inactive product

- **WHEN** an item save is refused because a product of the draft is missing or inactive
- **THEN** the editor explains that an inactive product must be removed, keeps the pending edit visible and does not offer to retry the same items

#### Scenario: Use the builder on a narrow screen

- **WHEN** the builder opens at 390 px
- **THEN** the product search, item controls and credit comparison are usable without horizontal page scrolling
