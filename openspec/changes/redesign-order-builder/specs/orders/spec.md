## ADDED Requirements

### Requirement: Projected credit of the order being built

Beside the items, a section "Resumo do pedido" SHALL show "Total do pedido", "Limite de crédito" (the customer's limit as read from the customer card, or "indisponível agora" when it cannot be read), "Crédito disponível atual", a bar "Comprometimento projetado" and "Crédito restante após o pedido" with "Projeção deste pedido: não reserva crédito nem atualiza o ERP.". The bar SHALL draw, as shares of the limit, the open amount, the overdue amount and the order total ("Em aberto", "Vencido", "Este pedido", "Restante"), never wider than its track, and SHALL be named "Comprometimento projetado de N% do limite." with N rounded to a whole percent, which can pass 100. When the limit cannot be read and credit is available, the bar SHALL use the available credit as its base, read "do disponível" and show only "Este pedido" and "Restante"; with neither, it SHALL read "—" and be named "Sem limite para medir o comprometimento.". A negative remaining credit SHALL be shown with its minus sign and marked as over the limit in words and colour. The projection MUST NOT decide the credit: the decision shown is always the server's. With a customer status block the bar and the remaining credit SHALL NOT be shown. When the total changes, the total and the remaining credit SHALL move to their new values, at once with reduced motion, and the size of the change SHALL be shown for a moment without being announced.

#### Scenario: Projection within the limit

- **GIVEN** the customer card reads a limit of R$ 10.000,00 with R$ 3.000,00 open and R$ 1.000,00 overdue, and the draft has R$ 2.000,00 with R$ 6.000,00 available
- **WHEN** the editor opens
- **THEN** the bar is named "Comprometimento projetado de 60% do limite." and "Crédito restante após o pedido" shows R$ 4.000,00

#### Scenario: Projection over the available credit

- **WHEN** the order total exceeds the available credit
- **THEN** the remaining credit is negative with its minus sign, the percentage passes 100 and the bar does not grow beyond its track, while the decision shown is the one the server saved

#### Scenario: Limit not readable

- **WHEN** the customer card cannot be read and R$ 5.000,00 is available
- **THEN** "Limite de crédito" shows "indisponível agora" and the bar measures the order against the available credit

#### Scenario: Customer status block

- **WHEN** the saved decision is a customer status block
- **THEN** neither the bar nor the remaining credit is shown

### Requirement: Submission screen

A sent or sending order SHALL be shown on a screen titled "Pedido" followed by the first eight characters of its ID, with a "Voltar" button that returns to the previous screen of the portal, or opens `/clientes` when the screen was opened directly, and a section "Envio ao ERP" with a picture of the order travelling to the ERP. The picture SHALL follow the state reported by the backend and never drive it: it moves only while a send or consultation is open, not at all with reduced motion, and it is hidden from assistive technology, while the text beside it carries the meaning in a status region. The first send from the draft SHALL replace the editor by this screen until the send is answered. The title of the status text SHALL read "Enviando ao ERP" while the send is open, "Consultando o ERP" while the status is consulted, "Pedido registrado com sucesso" once the ERP accepted the order, "Envio não concluído" when the send failed and can be tried again, and "Resultado ainda não confirmado" when the result must be consulted before any new attempt.

#### Scenario: Back to where the person came from

- **WHEN** the person opened the order from the draft and activates "Voltar" on the submission screen
- **THEN** the previous screen of the portal is shown

#### Scenario: Opened directly

- **WHEN** the submission screen was opened from a typed address and the person activates "Voltar"
- **THEN** `/clientes` is opened and the person stays in the portal

#### Scenario: Unfinished send titles

- **WHEN** the submission screen shows a send that failed with "Tentar de novo" available, and then a send whose result must be consulted
- **THEN** the title reads "Envio não concluído" in the first case and "Resultado ainda não confirmado" in the second, the latter with "O pedido pode ou não ter sido criado no ERP. Consulte a situação antes de tentar de novo."

#### Scenario: First send takes the screen

- **WHEN** the actor activates "Enviar ao ERP" and the answer is pending
- **THEN** the editor is replaced by the submission screen with "Enviando ao ERP" and "Aguardando a confirmação do ERP." announced, and no second request can be sent

## MODIFIED Requirements

### Requirement: Choose or open a draft for a customer

The order builder SHALL require a seller or manager session. Starting from a customer SHALL show "Ficha do cliente" back to the card, the title "Rascunhos do cliente" with the customer's name and code when the customer card can be read, a "Novo pedido" action that reads "Criando novo rascunho…" while pending, and a section "Pedidos em montagem" with "1 rascunho" or "N rascunhos" listing the saved drafts the API authorizes, each with "Pedido" followed by the first eight characters of its ID as a link, its total and its last update; the whole row SHALL open the draft. Without drafts it SHALL say "Nenhum rascunho para este cliente." and "Use “Novo pedido” para começar a montar um pedido.". "Novo pedido" SHALL create an independent empty draft. The actor SHALL be able to reopen a draft by its ID. Repeated attempts belonging to one creation action SHALL resolve to the same order. The builder SHALL open its editor when the order is editable, show current submission state for an authorized order whose submission is underway or finished, and explain when access is lost or the order is outside the builder flow. The editor SHALL accept detail and save responses with an empty seller assignment.

#### Scenario: Resume the selected draft

- **WHEN** a seller opens the builder for a customer with two drafts and chooses one
- **THEN** the selected draft opens with its own saved items, while the other draft remains available

#### Scenario: Start another draft and retry a failed request

- **WHEN** a seller or manager chooses "Novo pedido" and retries after an interrupted request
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

#### Scenario: Customer named in the list of drafts

- **WHEN** a seller opens the drafts of "Construções Sobral" (code "C0101") and the customer card can be read
- **THEN** the title "Rascunhos do cliente" is followed by "Construções Sobral · C0101", each draft shows "Pedido" with its short ID, total and last update, and a card that cannot be read leaves the list usable without the name

### Requirement: Find products and edit valid quantities

The builder SHALL offer a section "Incluir produtos" with a field named "Buscar produto por código ou descrição" and a "Buscar" action. Typing SHALL suggest active products 200 milliseconds after the person stops, from 2 characters on; Enter or "Buscar" SHALL search at once whatever the length. A shorter text SHALL keep the last suggestions, an empty field SHALL clear them and show "Digite o código ou a descrição para ver sugestões de produtos ativos do ERP.", and earlier suggestions SHALL stay, marked busy, while the next ones load. Each result SHALL show code, description, unit and list price, a quantity starting at 1 and "Adicionar". "Nenhum produto ativo encontrado." SHALL be shown for an empty answer and "Não foi possível buscar os produtos." with the reason and "Tentar novamente" for a failure. Authorized sellers and managers SHALL be able to add or remove a product and edit its quantity to an integer greater than zero. The items SHALL be in a section "Itens do pedido" with "N de 50 itens" and a table "Produto", "Preço unitário", "Quantidade", "Subtotal" and a remove action named "Remover" followed by the description; without items it SHALL say "Nenhum item no pedido." and "Use a busca acima para incluir produtos.". Adding the same product again SHALL sum the quantity on the existing line. At 50 distinct products, adding a different product SHALL be blocked with a visible explanation. A saved line whose product is no longer active SHALL be flagged with an explanation that it must be removed before the draft can be saved, and SHALL remain removable.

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

#### Scenario: Suggestions while typing

- **WHEN** the actor types "cab" and stops
- **THEN** one product request with "cab" is made 200 milliseconds after the last keystroke and the suggestions appear without pressing "Buscar"

#### Scenario: One character

- **WHEN** suggestions for "cab" are shown and the actor erases down to "c"
- **THEN** no request is made and the suggestions for "cab" stay, while pressing Enter searches "c" at once

#### Scenario: Empty field

- **WHEN** the actor empties the field
- **THEN** the suggestions disappear and the hint is shown

### Requirement: Save changes and show the credit comparison

The builder SHALL save valid changes automatically and show in its header whether a change is saved ("Alterações salvas"), being saved ("Salvando alterações…") or needs another attempt ("Há alterações pendentes."). It SHALL show the saved unit price and the current subtotal, total and available credit in reais, except where a current ERP amount block replaces the available credit. It SHALL present the backend's credit decision for the saved draft in "Resumo do pedido" using visible and accessible text, for sellers and managers and for drafts with or without an assigned seller. An allowed decision SHALL show “Crédito liberado” and “O total cabe no crédito disponível.”. A customer status block SHALL show “Crédito não liberado” and explain the customer's status as the reason, as “Pedido bloqueado: cliente bloqueado.”, “… inativo.” or “… em prospecção.”. An insufficient credit decision SHALL show “Crédito insuficiente”, the total, available credit and amount over the limit in reais, the latter as “Excedente: R$ X”. The decision SHALL update when a save succeeds or a draft is reopened, and a credit block SHALL leave valid edits saveable. A save conflict or failure SHALL be shown to the user. A save refused because a product is missing or inactive SHALL be explained as such, without displaying server text. The builder SHALL work at 390 px without horizontal scrolling. The builder SHALL offer the send action as defined by the current credit check requirement.

#### Scenario: Reopen a saved draft

- **WHEN** an authorized actor makes a valid change, sees it saved, leaves the page and reopens its URL
- **THEN** the draft displays the saved quantities, prices, total and latest credit decision returned by the server

#### Scenario: Show credit release for an eligible draft

- **WHEN** a draft opens with an allowed credit decision, including when the total equals the available credit
- **THEN** the editor shows “Crédito liberado” beside the order amounts and, when the draft has items, offers “Enviar ao ERP” as available

#### Scenario: Cross the available credit

- **WHEN** a valid quantity change results in an insufficient credit decision and the seller then saves a quantity that fits the available credit
- **THEN** the blocked response shows the saved total, available credit and excess in reais, both saves succeed and the updated draft shows “Crédito liberado”

#### Scenario: Show a block based on customer status

- **WHEN** the server returns a customer status block for an existing draft, including when the total also exceeds available credit
- **THEN** the editor explains that the customer is not active and shows the status as the blocking reason while keeping the existing draft saveable

#### Scenario: Manager sees the credit decision

- **WHEN** a manager opens and saves an unassigned draft or a seller's draft
- **THEN** the editor shows the decision returned for that saved draft, as for a seller, and keeps valid edits saveable

#### Scenario: Save fails

- **WHEN** an item save fails while an authorized actor is editing
- **THEN** the editor shows the failure, keeps the pending edit visible and offers to retry when the failure is transient

#### Scenario: Save refused for an inactive product

- **WHEN** an item save is refused because a product of the draft is missing or inactive
- **THEN** the editor explains that an inactive product must be removed, keeps the pending edit visible and does not offer to retry the same items

#### Scenario: Credit decision is missing or malformed

- **WHEN** a draft read or item save receives a response with a missing or invalid credit decision
- **THEN** the editor handles the response as a failed operation and does not display a decision based on that response

#### Scenario: Use the builder on a narrow screen

- **WHEN** the builder opens at 390 px
- **THEN** the product search, item controls, credit decision and amounts are readable and usable without horizontal page scrolling

### Requirement: Check the current credit before sending

The builder SHALL always show “Enviar ao ERP” in "Resumo do pedido", followed by “O crédito será conferido novamente no momento do envio.”. It SHALL be available only while the draft has items, its saved credit decision is allowed, no item change is pending or failed and no consultation is required; otherwise it SHALL be marked unavailable, do nothing when activated and show its reason: “Aguarde o salvamento das alterações.”, “Salve as alterações pendentes antes de enviar.”, “Inclua ao menos um produto para enviar.”, “O crédito ou a situação do cliente impede o envio.” or “Consulte a situação do envio antes de enviar.”. Activating it SHALL request submission with the reviewed draft version. Submission SHALL announce its progress and result and prevent repeated activation while running. A current ERP credit block SHALL replace the credit release with its reason and make the send action unavailable. A current amount block SHALL replace the synchronized available credit by the ERP's. The block SHALL stop applying to a later edited draft. The editor SHALL remain available when a business conflict returns the order to `DRAFT`.

#### Scenario: Credit confirmed

- **WHEN** the ERP credit check allows the draft and the ERP accepts the submission
- **THEN** the builder shows “Pedido registrado com sucesso” with the ERP order number

#### Scenario: Blocked by the current limit

- **WHEN** the submission finds insufficient current credit
- **THEN** the builder shows “Envio bloqueado: o total excede o limite disponível.”, the ERP's available limit as “Crédito disponível atual”, the total and the excess in reais, and the send action is unavailable with its reason
- **AND** the synchronized available credit is shown again when the draft changes

#### Scenario: Blocked by the current customer status

- **WHEN** the submission finds that the customer is no longer active
- **THEN** the builder explains the status as the reason and the send action is unavailable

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
- **THEN** “Enviar ao ERP” is unavailable, activating it sends nothing, and the matching reason is shown

#### Scenario: Draft without items

- **WHEN** the draft has no items, even with an allowed decision
- **THEN** “Enviar ao ERP” is unavailable with “Inclua ao menos um produto para enviar.”

#### Scenario: Use the check on a narrow screen

- **WHEN** an actor submits by keyboard at 390 px
- **THEN** the action and its result are usable without horizontal page scrolling

### Requirement: Review changed ERP prices before sending

The builder SHALL present pending ERP price changes in a dialog “Preços mudaram no ERP” with a table of the affected lines (“Produto”, “Antes”, “Agora” with the signed difference per unit), the new total as “Novo total” and an explicit confirmation action. Confirmation SHALL submit the exact reviewed revision and price confirmation identifier. The actor SHALL be able to return to editing without approving the prices, with “Voltar ao pedido” or by closing the dialog. Pending confirmation SHALL remain available after reopening an editable order. The builder SHALL show recognized item refusals in Portuguese without exposing raw ERP errors. When the ERP refuses the order, the builder SHALL return it to the editable draft and show “O ERP recusou o pedido.” followed by one reason per refusal reason, in Portuguese and without any raw ERP text. A customer reason SHALL read “o cliente deste pedido não foi aceito pelo ERP”. A product reason SHALL read “o produto {description} não foi aceito pelo ERP”. A quantity reason SHALL read “a quantidade de {description} não foi aceita pelo ERP”. An items reason SHALL read “os itens do pedido não foram aceitos pelo ERP”. An other reason SHALL add no specific reason. The description SHALL be that of the draft item identified by the reason, or “um dos itens” when none is identified. The notice SHALL end with “Ajuste o item e envie de novo.” when a reason names an item of the draft, and otherwise with “Ajuste o pedido e envie de novo.” The refusal SHALL remain visible after reopening the draft and SHALL clear when the draft changes. Each reason text SHALL appear once, even when several reasons produce the same text. When the ERP reports changed prices but their details cannot be read, the builder SHALL show “Os preços mudaram no ERP. Consulte a situação para revisar os novos preços.” and “Consultar situação”, and SHALL NOT offer the send action as available until the details are read.

#### Scenario: Review and confirm the changed prices

- **WHEN** submission returns new prices for one or more lines, including changes whose net total is zero
- **THEN** the builder shows the dialog “Preços mudaram no ERP” with “Antes”, “Agora” and the new total, and sends the review only when the actor activates “Confirmar novos preços e enviar”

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
- **THEN** the builder shows “Os preços mudaram no ERP. Consulte a situação para revisar os novos preços.” and “Consultar situação” with the send action unavailable, and shows the price review after a successful consultation

### Requirement: Recover and display submission state

The builder SHALL read the current status after a submission timeout or reload and while submission is in progress. Status reads SHALL never start a submission. The submission screen SHALL show the state as visible text in a status region: “Enviando ao ERP” with “Aguardando a confirmação do ERP.” while submission is in progress; “Consultando o ERP” with “Verificando se o pedido já foi registrado.” while a recovery consults the ERP or the status reports a wait action after a send error; “Pedido registrado com sucesso” with “Número no ERP” and the number for an order recorded as sent; and “Erro de envio” for every submission error, including an uncertain result, under “Envio não concluído” when a retry is available or “Resultado ainda não confirmado” when the result is unknown. An order recorded as sent SHALL display the ERP number and the ERP total as “Total final no ERP” and keep item editing unavailable. If an accepted ERP price or total differs from what the actor reviewed, the builder SHALL disclose the discrepancy with the reviewed total and the signed difference for comparison. On every submission error it SHALL offer “Tentar de novo”, except when the outcome of a send is unknown and the status cannot be read: then it SHALL show “Erro de envio”, “Não foi possível confirmar o envio ao ERP” and offer “Consultar situação”. When the backend reports that the order was not created and a retry is available, the builder SHALL also show “O pedido não foi criado no ERP. Tentar de novo usa a mesma chave de envio: não duplica.” An uncertain result SHALL show “Não foi possível confirmar o envio ao ERP” and “O pedido pode ou não ter sido criado no ERP. Consulte a situação antes de tentar de novo.”, and SHALL NOT state that the order was not created. The retry action SHALL consult the ERP through the backend without implying that a new order will be sent, and its result SHALL be shown as a sent order, a submission error, or an editable draft with a price review, credit block or ERP refusal. Access failures SHALL clear the visible submission state. Progress, “Enviando ao ERP” or “Consultando o ERP”, SHALL be shown while a send or recovery request is in progress or the status reports a wait action, and an order whose recovery is available SHALL show “Erro de envio” with the matching guidance instead, never together with a progress text. A rate-limited send or recovery SHALL show “Erro de envio” and “Muitas tentativas em pouco tempo. Aguarde um minuto e tente novamente.” and SHALL NOT be presented as a verification failure. A recovery request that fails with an error other than a submission outcome SHALL show “Não foi possível concluir a nova tentativa.” followed by the reason of the failure. An order outside the draft whose status cannot be read SHALL show “Não foi possível consultar a situação do pedido.” and offer “Consultar situação”.

The progress display SHALL also follow an active recovery after a reload while the status reports a wait action.

#### Scenario: Reopen an in-progress or sent order

- **WHEN** the actor reloads while submission is in progress and the backend later reports success
- **THEN** the builder shows “Enviando ao ERP” and then “Pedido registrado com sucesso” with the ERP number and final ERP amount without issuing a new submission request

#### Scenario: Show the sent status

- **WHEN** an order is recorded as sent
- **THEN** the builder shows the text “Pedido registrado com sucesso” with “Número no ERP”, the number and “Total final no ERP”, and the state is not conveyed by color alone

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
- **THEN** the builder shows “Pedido registrado com sucesso” with the ERP number if the ERP accepts it, the refusal reasons on the editable draft if the ERP refuses it, or the price review if prices changed

#### Scenario: Report different reviewed and ERP totals

- **WHEN** acceptance reports an ERP price or total different from the review
- **THEN** the builder shows the order as sent with the ERP number and displays the discrepancy, both totals and their difference in reais, including when the total difference is zero

#### Scenario: Hide submission state after access is lost

- **WHEN** the actor changes session or the status read reports lost access
- **THEN** the builder does not show the previous order's ERP number, draft or recovery action

#### Scenario: Reload while the ERP is being consulted

- **WHEN** the actor reloads during recovery and the API reports `SEND_ERROR` with `nextAction: "wait"`
- **THEN** the screen shows “Consultando o ERP”, continues reading status until the recovery resolves, and shows the final result or the available retry action without issuing a new submission request

#### Scenario: Show a rate-limited send

- **WHEN** the actor sends a draft and the backend answers that the actor sent too many requests
- **THEN** the builder shows “Erro de envio” and “Muitas tentativas em pouco tempo. Aguarde um minuto e tente novamente.”, does not state that the verification failed, and keeps the draft and the send action

#### Scenario: Show a failed recovery

- **WHEN** the actor selects “Tentar de novo” on an order with a send error and the backend answers with a rate limit, a server error or no response
- **THEN** the screen shows “Não foi possível concluir a nova tentativa.” with the reason of the failure and keeps “Tentar de novo”

#### Scenario: Show an in-progress order whose recovery is available

- **WHEN** the API reports `SENDING` with `nextAction: "retry-send"`
- **THEN** the screen shows “Erro de envio”, “O pedido não foi criado no ERP. Tentar de novo usa a mesma chave de envio: não duplica.” and “Tentar de novo”, and does not show “Enviando ao ERP”

#### Scenario: Show progress while sending from the draft

- **WHEN** the actor sends a draft and the request is in progress
- **THEN** the editor and its send action give way to the submission screen, which shows the status text “Enviando ao ERP” until the send is answered

#### Scenario: Unknown outcome without a readable status

- **WHEN** the send request fails without a response and the following status read fails
- **THEN** the builder shows “Erro de envio”, “Não foi possível confirmar o envio ao ERP” and “Consultar situação”, with the send action unavailable

#### Scenario: Unreadable status of an order outside the draft

- **WHEN** the draft is no longer editable and the status read fails
- **THEN** the screen shows “Não foi possível consultar a situação do pedido.” and “Consultar situação”, and shows the current status after a successful consultation
