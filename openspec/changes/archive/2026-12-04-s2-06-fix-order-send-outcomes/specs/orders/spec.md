## MODIFIED Requirements

### Requirement: Recover and display submission state

The builder SHALL read the current status after a submission timeout or reload and while submission is in progress. Status reads SHALL never start a submission. The order screen SHALL show a status as visible text: “Enviando” while submission is in progress, “Enviado ao ERP” for an order recorded as sent, and “Erro de envio” for every submission error, including an uncertain result. An order recorded as sent SHALL display the ERP number and the ERP total as the final amount and keep item editing unavailable. If an accepted ERP price or total differs from what the actor reviewed, the builder SHALL disclose the discrepancy with the reviewed total and the signed difference for comparison. On every submission error it SHALL offer “Tentar de novo”. When the backend reports that the order was not created and a retry is available, the builder SHALL also show “O pedido não foi criado no ERP. Tentar de novo usa a mesma chave de envio: não duplica.” An uncertain result SHALL show “Não foi possível confirmar o envio ao ERP” and SHALL NOT state that the order was not created. The retry action SHALL consult the ERP through the backend without implying that a new order will be sent, and its result SHALL be shown as a sent order, a submission error, or an editable draft with a price review, credit block or ERP refusal. Access failures SHALL clear the visible submission state.

The progress display SHALL also follow an active recovery after a reload while the status reports a wait action.

#### Scenario: Reopen an in-progress or sent order

- **WHEN** the actor reloads while submission is in progress and the backend later reports success
- **THEN** the builder shows “Enviando” and progress and then “Enviado ao ERP” with the ERP number and final ERP amount without issuing a new submission request

#### Scenario: Show the sent status

- **WHEN** an order is recorded as sent
- **THEN** the builder shows the text “Enviado ao ERP” with the ERP number and final amount, and the state is not conveyed by color alone

#### Scenario: Read the outcome after a browser timeout

- **WHEN** the send request times out in the browser
- **THEN** the builder looks up the persisted status, shows the resulting state and does not automatically issue a new send request

#### Scenario: Retry a pre-dispatch failure

- **WHEN** the backend reports that the order was not created and a retry is available, and the actor selects “Tentar de novo”
- **THEN** the builder shows “Erro de envio”, “O pedido não foi criado no ERP. Tentar de novo usa a mesma chave de envio: não duplica.” and “Tentar de novo”, requests recovery once and presents the new result

#### Scenario: Consult an uncertain or stale attempt

- **WHEN** an uncertain attempt or stale dispatch can be consulted and the actor selects “Tentar de novo”
- **THEN** the builder shows progress and then the ERP number if found or “Erro de envio” with the unresolved message and the same recovery action

#### Scenario: Show an uncertain result as a send error

- **WHEN** the backend reports an uncertain result
- **THEN** the builder shows “Erro de envio”, “Não foi possível confirmar o envio ao ERP” and “Tentar de novo”, without the statement that the order was not created

#### Scenario: Retry after an uncertain result ends in success, refusal or price review

- **WHEN** the actor selects “Tentar de novo” after an uncertain result and the backend finds no order and resends it
- **THEN** the builder shows “Enviado ao ERP” with the ERP number if the ERP accepts it, the refusal reasons on the editable draft if the ERP refuses it, or the price review if prices changed

#### Scenario: Report different reviewed and ERP totals

- **WHEN** acceptance reports an ERP price or total different from the review
- **THEN** the builder shows the order as sent with the ERP number and displays the discrepancy, both totals and their difference in reais, including when the total difference is zero

#### Scenario: Hide submission state after access is lost

- **WHEN** the actor changes session or the status read reports lost access
- **THEN** the builder does not show the previous order's ERP number, draft or recovery action

#### Scenario: Reload while the ERP is being consulted

- **WHEN** the actor reloads during recovery and the API reports `SEND_ERROR` with `nextAction: "wait"`
- **THEN** the screen shows “Enviando”, continues reading status until the recovery resolves, and shows the final result or the available retry action without issuing a new submission request
