## ADDED Requirements

### Requirement: Order draft summary

For an order result with a draft proposal, the result SHALL start with a summary headed "Rascunho do pedido". Once the customer is known (confirmed by CNPJ, or chosen by the user), the summary SHALL show that customer's name in large type with its ERP code and formatted CNPJ below. While the customer is still to be chosen it SHALL show "Cliente a escolher" with "Sem correspondência automática" below; when no customer was found it SHALL show "Cliente não encontrado" with "Sem correspondência" below. The summary SHALL always say "Confira os valores. Nada foi salvo.". Once the customer is known it SHALL also say how many lines of the document are in the draft, as "N de M linhas ligadas ao catálogo", or "N de 1 linha ligada ao catálogo" for a document of one line, counting the lines linked by the system and the lines whose chosen candidate entered the draft, and following the user's choices.

#### Scenario: Confirmed customer

- **WHEN** an order result with a draft proposal has the customer confirmed and four lines, two of them linked
- **THEN** the summary shows "Rascunho do pedido", the customer's name, ERP code and formatted CNPJ, "Confira os valores. Nada foi salvo." and "2 de 4 linhas ligadas ao catálogo"

#### Scenario: Customer still to be chosen

- **WHEN** the customer outcome is `needs_choice` and no customer is chosen
- **THEN** the summary shows "Cliente a escolher" and "Sem correspondência automática", and no line count

#### Scenario: Customer chosen

- **WHEN** the user chooses the second customer option
- **THEN** the summary shows that customer's name, ERP code and formatted CNPJ, and the line count

#### Scenario: Customer not found

- **WHEN** the customer outcome is `not_found`
- **THEN** the summary shows "Cliente não encontrado" and "Sem correspondência", and no line count

#### Scenario: Count follows a product choice

- **WHEN** a document of two lines has one linked line and one line to choose, and the user chooses a candidate with the same unit
- **THEN** the count goes from "1 de 2 linhas ligadas ao catálogo" to "2 de 2 linhas ligadas ao catálogo"

#### Scenario: One line

- **WHEN** a document of one linked line has its customer confirmed
- **THEN** the summary shows "1 de 1 linha ligada ao catálogo"

### Requirement: Order draft layout

For an order result with a draft proposal, the section "Proposta de triagem" SHALL show, in this order: the summary defined by "Order draft summary"; "Tipo de documento" as a small label with "Pedido" and the reason, the reason shortened to two lines with "ver completo" (then "ver menos") when it is longer than 160 characters, followed by "Esta é uma proposta para você conferir. Nada foi salvo."; "Avisos para conferir" with the alerts and the alert notices defined by "Alerts of the order proposal"; "Cliente" with the customer outcome; "Linhas do documento" with the lines; "Itens do rascunho" with the draft items; "Observações" with the notes; "Passo a passo", folded; and, at the end, the statement that the agent only proposes, the first missing condition, any opening failure, and "Abrir na montagem". The whole of it SHALL be a region named "Rascunho do pedido". It SHALL NOT show the notice strip, "Justificativa", "Pontos de atenção", or a closing "Cliente:" line.

Every state of the customer and of a line SHALL be given in words, with no marker standing for it. Each draft item SHALL be labelled "Item N", in order, starting at 1. "Abrir na montagem" SHALL look unavailable while it cannot be used, and show a turning mark while the draft opens. An opening failure SHALL be announced as an alert. The parts SHALL enter one after another unless the user prefers reduced motion, in which case nothing SHALL move.

#### Scenario: Reading order

- **WHEN** an order result with a draft proposal is shown
- **THEN** "Rascunho do pedido", "Tipo de documento", "Avisos para conferir", "Cliente", "Linhas do documento", "Itens do rascunho", "Observações", "Passo a passo" and "Abrir na montagem" come in this order

#### Scenario: Old parts not shown

- **WHEN** an order result with a draft proposal is shown
- **THEN** neither "Justificativa", nor "Pontos de atenção", nor a line starting with "Cliente:" and ending with "Nada foi salvo." is shown

#### Scenario: Long reason

- **WHEN** the reason of an order result with a draft proposal is longer than 160 characters and the user activates "ver completo"
- **THEN** the whole reason is shown and the control reads "ver menos"

#### Scenario: States in words

- **WHEN** an order result shows a confirmed customer, a linked line and a line without product
- **THEN** "confirmado pelo CNPJ", "Ligado ao catálogo" and "Sem produto no catálogo" are shown in words and no marker dot stands beside them

#### Scenario: Draft items labelled

- **WHEN** the draft has two items
- **THEN** they are labelled "Item 1" and "Item 2"

#### Scenario: Reduced motion

- **WHEN** the user prefers reduced motion and an order result with a draft proposal is shown
- **THEN** no part of the result moves

#### Scenario: Other results keep their layout

- **WHEN** the result is an order without a draft proposal or a document classified as `other`
- **THEN** the notice strip, "Justificativa", "Pontos de atenção" and the closing customer line are shown as before

## MODIFIED Requirements

### Requirement: Classification result

On success the system SHALL show, in a section named "Proposta de triagem", the document type as "Pedido" (`order`), "Contrato" (`contract`), or "Outro documento" (`other`), together with the reason received. For a result without a contract proposal and without an order proposal, the section SHALL show the notice "Esta é uma proposta para você conferir. Nada foi salvo.", the reason under "Justificativa", closed by default and opened by keyboard, and SHALL end with the customer state in words, as defined by "Customer outcome", followed by "Nada foi salvo.".

For a contract result with a proposal, the section SHALL show, in this order: the proposal summary; "Tipo de documento" as a small label with "Contrato" and the reason, the reason shortened to two lines with "ver completo" (then "ver menos") when it is longer than 160 characters, followed by the proposal notice "Esta é uma proposta para você conferir. Nada foi salvo." until a contract of that result is saved or may have been saved, as defined by "Successful registration"; the rest of the proposal; "Observações" in a box; and "Passo a passo" folded, opened and closed by its title, with the steps unchanged. It SHALL NOT show the notice bar, "Justificativa", or the closing customer line of the other results, because its notice may stop being true and its customer is the proposal's.

For an order result with an order proposal, the section SHALL follow "Order draft layout".

#### Scenario: Order

- **WHEN** the answer classifies the document as `order` without an order proposal
- **THEN** "Pedido" is shown with the proposal notice, and opening "Justificativa" shows the reason

#### Scenario: Order with a draft proposal

- **WHEN** the answer classifies the document as `order` with an order proposal
- **THEN** "Pedido" is shown under "Tipo de documento" with the reason and the proposal notice, and "Justificativa" is not shown

#### Scenario: Contract and other

- **WHEN** the answer classifies the document as `contract` or `other`
- **THEN** "Contrato" or "Outro documento" respectively is shown with the reason: for `other` under "Justificativa", for `contract` under "Tipo de documento" with the proposal notice

#### Scenario: Contract result layout

- **WHEN** a contract result with a proposal is shown
- **THEN** the summary comes before "Tipo de documento", the steps are shown only after "Passo a passo" is opened, and neither "Justificativa" nor a closing "Cliente:" line is shown

### Requirement: Customer outcome

For a result that is not classified as `contract`, the system SHALL show the customer outcome received, with each customer's name, ERP code, and CNPJ formatted as `00.000.000/0000-00`; a CNPJ value that is not exactly 14 digits SHALL be shown as received. For `confirmed` it SHALL show "Correspondência automática · confirmado pelo CNPJ" and the one customer under "Cliente confirmado pelo CNPJ:". For `needs_choice` it SHALL show "Conferência necessária · sem correspondência automática", say "Uma pessoa deve escolher o cliente entre as opções:" and offer every option in the order received for choosing, with none chosen in advance. For `not_found` it SHALL show "Sem correspondência" and "Cliente não encontrado.". For a result shown without an order proposal, the end of the proposal SHALL read "Cliente: correspondência automática.", "Cliente: aguardando escolha.", "Cliente: seleção manual." after a choice, or "Cliente: sem correspondência."; for an order result with an order proposal there SHALL be no such closing line. For an order result with an order proposal, the words above SHALL be read in the "Cliente" section in the same order; the parts after "·" and the lead-in "Cliente confirmado pelo CNPJ:" MAY be presented apart from the rest, but SHALL remain in the text read by assistive technology. It MUST NOT offer to save or confirm a customer. For a result classified as `contract`, the customer SHALL be shown only as defined by "Customer of a contract".

#### Scenario: Confirmed

- **WHEN** the outcome is `confirmed` and the result has no order proposal
- **THEN** that customer's name, ERP code, and formatted CNPJ are shown as confirmed, and the end reads "Cliente: correspondência automática. Nada foi salvo."

#### Scenario: Confirmed in an order draft

- **WHEN** the outcome is `confirmed` and the result has an order proposal
- **THEN** the "Cliente" section reads "Correspondência automática · confirmado pelo CNPJ" with that customer's name, ERP code, and formatted CNPJ, and no closing "Cliente:" line is shown

#### Scenario: Choice needed

- **WHEN** the outcome is `needs_choice` with three options
- **THEN** the three customers are offered in order, with the statement that a person must choose, none is chosen, none is presented as confirmed, and, without an order proposal, the end reads "Cliente: aguardando escolha."

#### Scenario: CNPJ that is not 14 digits

- **WHEN** a customer's CNPJ is not exactly 14 digits
- **THEN** it is shown unchanged and the rest of the result is shown normally

#### Scenario: Not found

- **WHEN** the outcome is `not_found`
- **THEN** "Cliente não encontrado." is shown and no customer is listed

#### Scenario: Choice made

- **WHEN** the user chooses one of the options of a result without an order proposal
- **THEN** a status announces "Cliente escolhido · seleção manual" with the chosen customer and "A escolha vale apenas nesta tela e não foi salva.", and the end reads "Cliente: seleção manual. Nada foi salvo."

#### Scenario: Choice made in an order draft

- **WHEN** the user chooses one of the options of an order result with an order proposal
- **THEN** a status announces "Cliente escolhido · seleção manual" with the chosen customer and "A escolha vale apenas nesta tela e não foi salva.", and no closing "Cliente:" line is shown

#### Scenario: Contract result

- **WHEN** the result is classified as `contract`
- **THEN** the result's customer section is not shown and the proposal's customer is shown instead

### Requirement: Notes and step by step

The system SHALL list the notes received under "Pontos de atenção" as a plain list with markers, not inside a highlighted box, and the steps received, in order, under "Passo a passo", closed by default, each step labelled "Leitura" (`read`), "Consulta" (`query`), or "Conclusão" (`conclusion`). With no notes it SHALL say "Nenhuma observação.". For a contract result with a proposal, and for an order result with an order proposal, the notes SHALL instead be listed under "Observações" in a box, as defined by "Classification result" and "Order draft layout", with the same labels, order, and "Nenhuma observação.". All text received, including reason, notes, and step descriptions, SHALL be shown as plain text and never interpreted as markup or links.

#### Scenario: Notes and steps

- **WHEN** the answer has two notes and steps of the three kinds and the user opens "Passo a passo"
- **THEN** both notes and all steps are shown in order with their labels

#### Scenario: No notes

- **WHEN** the answer has no notes
- **THEN** "Nenhuma observação." is shown

#### Scenario: Markup in a note

- **WHEN** a note contains HTML markup
- **THEN** the markup appears literally as text

#### Scenario: Notes of a contract result

- **WHEN** a contract result with a proposal has two notes
- **THEN** both are listed under "Observações", and no "Pontos de atenção" list is shown

#### Scenario: Notes of an order draft

- **WHEN** an order result with an order proposal has two notes and the user opens "Passo a passo"
- **THEN** both notes are listed under "Observações", the steps are shown in order with their labels, and no "Pontos de atenção" list is shown
