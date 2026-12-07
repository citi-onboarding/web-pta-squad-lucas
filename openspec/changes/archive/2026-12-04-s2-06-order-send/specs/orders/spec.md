## MODIFIED Requirements

### Requirement: Choose or open a draft for a customer

The order builder SHALL require a seller or manager session. Starting from a customer SHALL offer the actor the saved drafts the API authorizes, showing the order number, total and last update, and a way to create an independent empty draft. The actor SHALL be able to reopen a draft by its ID. Repeated attempts belonging to one creation action SHALL resolve to the same order. The builder SHALL open its editor when the order is editable, show current submission state for an authorized order whose submission is underway or finished, and explain when access is lost or the order is outside the builder flow. The editor SHALL accept detail and save responses with an empty seller assignment.

#### Scenario: Resume the selected draft

- **WHEN** a seller opens the builder for a customer with two drafts and chooses one
- **THEN** the selected draft opens with its own saved items, while the other draft remains available

#### Scenario: Start another draft and retry a failed request

- **WHEN** a seller or manager chooses to create another draft and retries after an interrupted request
- **THEN** the same new draft is opened once and the previous drafts remain available

#### Scenario: Retry after losing access to the customer

- **WHEN** a seller retries a creation attempt and the API returns 404 after a portfolio change
- **THEN** the builder explains that the draft is unavailable and leaves the editor closed

#### Scenario: Retry a creation whose order is already being sent

- **WHEN** retrying creation returns the original order ID and the order has left `DRAFT` for submission
- **THEN** the builder shows the current submission state and leaves its item controls unavailable

#### Scenario: Deny access to the builder

- **WHEN** a signed-in user whose role is neither seller nor manager opens a builder URL directly
- **THEN** the draft editor is unavailable

#### Scenario: Manager creates, edits and reopens an unassigned draft

- **WHEN** a manager explicitly creates a draft, saves an item change and reopens the editor for the draft whose seller is unassigned
- **THEN** the editor displays the saved items and totals and continues accepting valid edits

#### Scenario: Manager resumes a seller's draft

- **WHEN** a manager selects an authorized draft that was initiated by a seller
- **THEN** the editor displays the saved items and quantities and continues accepting valid edits

#### Scenario: Previously cached manager drafts are unavailable to a seller

- **WHEN** a seller opens a customer or draft previously viewed in the same browser by a manager
- **THEN** the UI only displays draft data authorized for the seller's current session

### Requirement: Check the current credit before sending

The builder SHALL offer “Enviar ao ERP” only while the draft has items, its saved credit decision is allowed and no item change is pending or failed. Activating it SHALL request submission with the reviewed draft version. Submission SHALL announce its progress and result and prevent repeated activation while running. A current ERP credit block SHALL replace the credit release and send action with its reason. A current amount block SHALL hide the synchronized available credit. The block SHALL stop applying to a later edited draft. The editor SHALL remain available when a business conflict returns the order to `DRAFT`.

#### Scenario: Credit confirmed

- **WHEN** the ERP credit check allows the draft and the ERP accepts the submission
- **THEN** the builder shows success with the ERP order number

#### Scenario: Blocked by the current limit

- **WHEN** the submission finds insufficient current credit
- **THEN** the builder shows the available limit, total and excess in reais, hides synchronized available credit and removes the send action
- **AND** the synchronized available credit is shown again when the draft changes

#### Scenario: Blocked by the current customer status

- **WHEN** the submission finds that the customer is no longer active
- **THEN** the builder explains the status as the reason and removes the send action

#### Scenario: Verification unavailable

- **WHEN** submission reports that it could not complete ERP verification before dispatch
- **THEN** the builder reports the failure and offers “Tentar de novo”

#### Scenario: Draft no longer accessible or editable

- **WHEN** submission is refused because the order is unavailable to the actor or is outside the builder flow
- **THEN** the builder explains why the editor is unavailable

#### Scenario: Repeated activation

- **WHEN** the actor activates the send action again while submission is running
- **THEN** the builder sends only one submission request

#### Scenario: Draft changes after or during a check

- **WHEN** a draft changes before a submission claim or is edited after a credit block
- **THEN** the builder refreshes the saved draft and does not apply the old result to the changed content

#### Scenario: No send action without a released and saved draft

- **WHEN** the saved decision is a block, or a change is pending or failed
- **THEN** the builder does not offer the send action

#### Scenario: Draft without items

- **WHEN** the draft has no items, even with an allowed decision
- **THEN** the builder does not offer the send action

#### Scenario: Use the check on a narrow screen

- **WHEN** an actor submits by keyboard at 390 px
- **THEN** the action and its result are usable without horizontal page scrolling

## ADDED Requirements

### Requirement: Review changed ERP prices before sending

The builder SHALL present pending ERP price changes with the old and new prices by line, the new total and an explicit confirmation action. Confirmation SHALL submit the exact reviewed revision and price confirmation identifier. The actor SHALL be able to return to editing without approving the prices. Pending confirmation SHALL remain available after reopening an editable order. The builder SHALL show recognized item and definitive business refusals in Portuguese without exposing raw ERP errors.

#### Scenario: Review and confirm the changed prices

- **WHEN** submission returns new prices for one or more lines, including changes whose net total is zero
- **THEN** the builder shows “Preços mudaram no ERP”, “Antes”, “Agora” and the new total, and sends the review only when the actor activates “Confirmar novos preços e enviar”

#### Scenario: Return to the draft and reopen it

- **WHEN** the actor chooses “Voltar ao pedido” and later reopens the draft
- **THEN** the saved prices are visible and a further submission requires the pending confirmation

#### Scenario: Revalidate a stale confirmation

- **WHEN** the submitted confirmation no longer applies to the currently saved draft or ERP prices
- **THEN** the builder asks the actor to review the current draft or presents the latest price differences

#### Scenario: Explain an item or business refusal

- **WHEN** submission returns a structured item or definitive business refusal and the draft is editable
- **THEN** the builder explains the refusal in Portuguese, guidance applies to the affected draft and no raw ERP message is shown

### Requirement: Recover and display submission state

The builder SHALL read the current status after a submission timeout or reload and while submission is in progress. Status reads SHALL never start a submission. An order recorded as sent SHALL display the ERP number and the ERP total as the final amount and keep item editing unavailable. If an accepted ERP price or total differs from what the actor reviewed, the builder SHALL disclose the discrepancy with the reviewed total and the signed difference for comparison. On a recoverable error it SHALL offer “Tentar de novo”. An uncertain result SHALL show “Não foi possível confirmar o envio ao ERP” and the retry action SHALL consult the ERP through the backend without implying that a new order will be sent. Access failures SHALL clear the visible submission state.

#### Scenario: Reopen an in-progress or sent order

- **WHEN** the actor reloads while submission is in progress and the backend later reports success
- **THEN** the builder shows progress and then the ERP number and final ERP amount without issuing a new submission request

#### Scenario: Read the outcome after a browser timeout

- **WHEN** the send request times out in the browser
- **THEN** the builder looks up the persisted status, shows the resulting state and does not automatically issue a new send request

#### Scenario: Retry a pre-dispatch failure

- **WHEN** the backend reports an available retry after a pre-dispatch failure and the actor selects “Tentar de novo”
- **THEN** the builder requests recovery once and presents the new result

#### Scenario: Consult an uncertain or stale attempt

- **WHEN** an uncertain attempt or stale dispatch can be consulted and the actor selects “Tentar de novo”
- **THEN** the builder shows progress and then the ERP number if found or the unresolved message with the same recovery action

#### Scenario: Report different reviewed and ERP totals

- **WHEN** acceptance reports an ERP price or total different from the review
- **THEN** the builder shows the order as sent with the ERP number and displays the discrepancy, both totals and their difference in reais, including when the total difference is zero

#### Scenario: Hide submission state after access is lost

- **WHEN** the actor changes session or the status read reports lost access
- **THEN** the builder does not show the previous order's ERP number, draft or recovery action
