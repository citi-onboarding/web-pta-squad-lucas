## MODIFIED Requirements

### Requirement: Review changed ERP prices before sending

The builder SHALL present pending ERP price changes with the old and new prices by line, the new total and an explicit confirmation action. Confirmation SHALL submit the exact reviewed revision and price confirmation identifier. The actor SHALL be able to return to editing without approving the prices. Pending confirmation SHALL remain available after reopening an editable order. The builder SHALL show recognized item refusals in Portuguese without exposing raw ERP errors. When the ERP refuses the order, the builder SHALL return it to the editable draft and show “O ERP recusou o pedido.” followed by one reason per refusal reason, in Portuguese and without any raw ERP text. A customer reason SHALL read “o cliente deste pedido não foi aceito pelo ERP”. A product reason SHALL read “o produto {description} não foi aceito pelo ERP”. A quantity reason SHALL read “a quantidade de {description} não foi aceita pelo ERP”. An items reason SHALL read “os itens do pedido não foram aceitos pelo ERP”. An other reason SHALL add no specific reason. The description SHALL be that of the draft item identified by the reason, or “um dos itens” when none is identified. The notice SHALL end with “Ajuste o item e envie de novo.” when a reason names an item of the draft, and otherwise with “Ajuste o pedido e envie de novo.” The refusal SHALL remain visible after reopening the draft and SHALL clear when the draft changes. Each reason text SHALL appear once, even when several reasons produce the same text. When the ERP reports changed prices but their details cannot be read, the builder SHALL show “Os preços mudaram no ERP. Consulte a situação para revisar os novos preços.” and “Consultar situação”, and SHALL NOT offer the send action until the details are read.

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

- **WHEN** submission returns a structured item refusal and the draft is editable
- **THEN** the builder explains the refusal in Portuguese, guidance applies to the affected draft and no raw ERP message is shown

#### Scenario: Explain an ERP refusal by quantity

- **WHEN** the ERP refuses the order with a quantity reason for an item of the draft
- **THEN** the draft is editable, the builder shows “O ERP recusou o pedido.”, “Motivo: a quantidade de” followed by the item description and “não foi aceita pelo ERP.”, and ends with “Ajuste o item e envie de novo.”

#### Scenario: Explain every reason of an ERP refusal

- **WHEN** the ERP refuses the order with customer, product, items or other reasons
- **THEN** the builder shows one Portuguese reason for each customer, product and items reason, adds none for other, names the product from the draft where one is identified, and ends with the guidance that fits whether an item was named

#### Scenario: Refusal without an identifiable item

- **WHEN** the refusal has a product or quantity reason without a product of the draft
- **THEN** the builder uses “um dos itens” as the description and ends with “Ajuste o pedido e envie de novo.”

#### Scenario: Keep an ERP refusal after reloading

- **WHEN** the actor reloads or reopens a draft whose latest submission was refused by the ERP
- **THEN** the builder shows the same refusal reasons, and removes them after the actor changes the draft

#### Scenario: Show a repeated refusal reason once

- **WHEN** the ERP refuses the order with two product reasons that identify no product of the draft
- **THEN** the builder shows the line “Motivo: o produto um dos itens não foi aceito pelo ERP.” once

#### Scenario: Changed prices whose details cannot be read

- **WHEN** submission reports changed prices and the status read that carries them fails
- **THEN** the builder shows “Os preços mudaram no ERP. Consulte a situação para revisar os novos preços.” and “Consultar situação” without the send action, and shows the price review after a successful consultation

### Requirement: Recover and display submission state

The builder SHALL read the current status after a submission timeout or reload and while submission is in progress. Status reads SHALL never start a submission. The order screen SHALL show a status as visible text: “Enviando” while submission is in progress, “Enviado ao ERP” for an order recorded as sent, and “Erro de envio” for every submission error, including an uncertain result. An order recorded as sent SHALL display the ERP number and the ERP total as the final amount and keep item editing unavailable. If an accepted ERP price or total differs from what the actor reviewed, the builder SHALL disclose the discrepancy with the reviewed total and the signed difference for comparison. On every submission error it SHALL offer “Tentar de novo”, except when the outcome of a send is unknown and the status cannot be read: then it SHALL show “Erro de envio”, “Não foi possível confirmar o envio ao ERP” and offer “Consultar situação”. When the backend reports that the order was not created and a retry is available, the builder SHALL also show “O pedido não foi criado no ERP. Tentar de novo usa a mesma chave de envio: não duplica.” An uncertain result SHALL show “Não foi possível confirmar o envio ao ERP” and SHALL NOT state that the order was not created. The retry action SHALL consult the ERP through the backend without implying that a new order will be sent, and its result SHALL be shown as a sent order, a submission error, or an editable draft with a price review, credit block or ERP refusal. Access failures SHALL clear the visible submission state. “Enviando” SHALL be shown while a send or recovery request is in progress or the status reports a wait action, and an order whose recovery is available SHALL show “Erro de envio” with the matching guidance instead. A rate-limited send or recovery SHALL show “Erro de envio” and “Muitas tentativas em pouco tempo. Aguarde um minuto e tente novamente.” and SHALL NOT be presented as a verification failure. A recovery request that fails with an error other than a submission outcome SHALL show “Não foi possível concluir a nova tentativa.” followed by the reason of the failure. An order outside the draft whose status cannot be read SHALL show “Não foi possível consultar a situação do pedido.” and offer “Consultar situação”.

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

#### Scenario: Show a rate-limited send

- **WHEN** the actor sends a draft and the backend answers that the actor sent too many requests
- **THEN** the builder shows “Erro de envio” and “Muitas tentativas em pouco tempo. Aguarde um minuto e tente novamente.”, does not state that the verification failed, and keeps the draft and the send action

#### Scenario: Show a failed recovery

- **WHEN** the actor selects “Tentar de novo” on an order with a send error and the backend answers with a rate limit, a server error or no response
- **THEN** the screen shows “Não foi possível concluir a nova tentativa.” with the reason of the failure and keeps “Tentar de novo”

#### Scenario: Show an in-progress order whose recovery is available

- **WHEN** the API reports `SENDING` with `nextAction: "retry-send"`
- **THEN** the screen shows “Erro de envio”, “O pedido não foi criado no ERP. Tentar de novo usa a mesma chave de envio: não duplica.” and “Tentar de novo”, and does not show “Enviando ao ERP…”

#### Scenario: Show progress while sending from the draft

- **WHEN** the actor sends a draft and the request is in progress
- **THEN** the builder shows the status text “Enviando”

#### Scenario: Unknown outcome without a readable status

- **WHEN** the send request fails without a response and the following status read fails
- **THEN** the builder shows “Erro de envio”, “Não foi possível confirmar o envio ao ERP” and “Consultar situação”, without the send action

#### Scenario: Unreadable status of an order outside the draft

- **WHEN** the draft is no longer editable and the status read fails
- **THEN** the screen shows “Não foi possível consultar a situação do pedido.” and “Consultar situação”, and shows the current status after a successful consultation
