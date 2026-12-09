## MODIFIED Requirements

### Requirement: Customer outcome

The system SHALL show the customer outcome received, with each customer's name, ERP code, and CNPJ formatted as `00.000.000/0000-00`; a CNPJ value that is not exactly 14 digits SHALL be shown as received. For `confirmed` it SHALL show the one customer as confirmed by CNPJ. For `needs_choice` it SHALL say that a person must choose and offer every option in the order received for choosing, with none chosen in advance. For `not_found` it SHALL say that no customer was found. It MUST NOT offer to save or confirm a customer by itself; the confirmed or chosen customer SHALL be used only when the user opens an order draft as defined in "Opening the draft in the order builder".

#### Scenario: Confirmed

- **WHEN** the outcome is `confirmed`
- **THEN** that customer's name, ERP code, and formatted CNPJ are shown as confirmed

#### Scenario: Choice needed

- **WHEN** the outcome is `needs_choice` with three options
- **THEN** the three customers are offered in order, with the statement that a person must choose, none is chosen, and none is presented as confirmed

#### Scenario: CNPJ that is not 14 digits

- **WHEN** a customer's CNPJ is not exactly 14 digits
- **THEN** it is shown unchanged and the rest of the result is shown normally

#### Scenario: Not found

- **WHEN** the outcome is `not_found`
- **THEN** "Cliente não encontrado." is shown and no customer is listed

#### Scenario: No customer save action

- **WHEN** any customer outcome is shown
- **THEN** there is no action that saves or confirms the customer alone

## ADDED Requirements

### Requirement: Order proposal validated at the boundary

The triage answer SHALL be accepted only when `orderProposal` is `null` or matches the published order proposal shape: lines with `asWritten`, `status`, `quantity`, `printedUnitPriceCents`, `priceDiffers`, and `candidates`; `items`; `proposedTotalCents`; `customerChecks`; and `alerts`. A missing `orderProposal` SHALL be read as `null`. An answer with an invalid `orderProposal`, including one whose `customerChecks` lack the confirmed customer or an option, SHALL be treated as an invalid answer and shown with the existing generic failure message.

#### Scenario: Valid order proposal

- **WHEN** the triage answer of an order holds a valid `orderProposal`
- **THEN** the result and the draft review are shown

#### Scenario: Missing order proposal

- **WHEN** the triage answer has no `orderProposal` field
- **THEN** the result is shown as before, with no draft review

#### Scenario: Customer checks missing

- **WHEN** the outcome is `confirmed` and `customerChecks` does not hold that customer
- **THEN** no result is shown and the generic failure message appears

#### Scenario: Invalid order proposal

- **WHEN** an item of `orderProposal.items` has a negative quantity
- **THEN** no result is shown and the generic failure message appears

### Requirement: Draft review of an order

When the classification is `order` and `orderProposal` is present, the result SHALL show a section "Rascunho do pedido" listing every line in order with its excerpt, as text, the written description, quantity, unit, and price, and its status: "Ligado ao catálogo" (`linked`), "Escolha o produto" (`needs_choice`), "Sem produto no catálogo" (`not_found`), "Produto inativo" (`inactive_product`), "Unidade diferente" (`unit_mismatch`), or "Quantidade não lida" (`invalid_quantity`). A linked line SHALL show its product code, description, unit, ERP price in reais, and quantity. The review SHALL state that the agent only proposes, that nothing was saved, and that the order is sent to the ERP only from the order builder. With no line in the draft, the review SHALL say "Nenhum item ligado ao catálogo.". Other classifications SHALL show no draft review.

#### Scenario: Linked line

- **WHEN** a line is `linked` to "P00014 · Disjuntor DIN monopolar 16A" by `UN` at 1890 cents with quantity 50
- **THEN** the line shows "Ligado ao catálogo", "P00014", the description, "UN", "R$ 18,90", and 50

#### Scenario: Line left for review shows no quantity

- **WHEN** a line is `unit_mismatch` with written quantity "30" and unit "metros"
- **THEN** the line shows "Unidade diferente", the written "30 metros" as written, and no proposed quantity

#### Scenario: Document text rendered as text

- **WHEN** an excerpt contains HTML markup
- **THEN** the markup is shown as plain text

#### Scenario: No item linked

- **WHEN** no line is in the draft
- **THEN** "Nenhum item ligado ao catálogo." is shown in the list of draft items

#### Scenario: Contract shows no draft review

- **WHEN** the classification is `contract`
- **THEN** no "Rascunho do pedido" section is shown

### Requirement: Alerts of the order proposal

The draft review SHALL show the alerts in the order received, in Portuguese: "Cliente não ativo: o pedido não pode ser criado." (`customer_not_active`), "Acima do crédito disponível: itens ligados somam R$ X e o disponível é R$ Y." (`over_credit_limit`), "Títulos vencidos: N, somando R$ Z." (`overdue_receivables`), "Linha N: produto inativo, não entra no pedido." (`inactive_product`), "Linha N: preço impresso R$ A, preço do ERP R$ B. Vale o preço do ERP." (`price_differs`), "Catálogo grande demais para ligar as linhas: confira cada item na montagem." (`catalog_incomplete`), and "Mais de 50 produtos: o rascunho aceita até 50." (`too_many_items`), with line numbers starting at 1. The proposal alerts (`catalog_incomplete` and `too_many_items`, with no customer and no line) SHALL be shown first, in the order received, whatever the customer decision, also while a choice is pending. Customer alerts SHALL be shown only for the confirmed customer or the customer the user chose; while a choice is pending, the review SHALL say "Escolha o cliente para ver os alertas." and show no customer alert, and SHALL NOT say "Nenhum alerta.". With a customer decided and no alert to show, it SHALL say "Nenhum alerta.".

The review SHALL follow the user's choices: the received `over_credit_limit` alerts SHALL be ignored, and the review SHALL show "Acima do crédito disponível" for the decided customer when the total of the items in the draft (linked lines and chosen candidates, at the ERP price) is above that customer's available credit, right after its `customer_not_active` alert, or first when there is none. A line whose chosen candidate enters the draft with a printed price different from that candidate's ERP price SHALL show the `price_differs` text with the chosen candidate's ERP price. Line alerts SHALL be shown in line order.

#### Scenario: Proposal alerts come first

- **WHEN** the proposal has a `too_many_items` alert and the confirmed customer has overdue receivables
- **THEN** "Mais de 50 produtos: o rascunho aceita até 50." is shown before "Títulos vencidos"

#### Scenario: Catalog too large while a choice is pending

- **WHEN** the proposal has a `catalog_incomplete` alert and the customer is still to be chosen
- **THEN** "Catálogo grande demais para ligar as linhas: confira cada item na montagem." is shown, together with "Escolha o cliente para ver os alertas."

#### Scenario: Price differs (Maracatu)

- **WHEN** line 3 has a `price_differs` alert, printed 10900 cents against 11610 cents
- **THEN** "Linha 3: preço impresso R$ 109,00, preço do ERP R$ 116,10. Vale o preço do ERP." is shown

#### Scenario: Alerts follow the chosen customer

- **WHEN** the outcome is `needs_choice`, the first option has overdue receivables and the second has none, and the user chooses the second
- **THEN** no overdue alert is shown, and choosing the first shows it

#### Scenario: Choice pending

- **WHEN** the outcome is `needs_choice` and no customer is chosen
- **THEN** "Escolha o cliente para ver os alertas." is shown with the line alerts only

#### Scenario: Credit follows the chosen candidates

- **WHEN** the linked items fit the available credit and the user chooses a candidate whose quantity times ERP price takes the draft total above it
- **THEN** "Acima do crédito disponível: itens ligados somam R$ X e o disponível é R$ Y." is shown with the new total, and it goes away when the choice is changed to a candidate that keeps the total within the credit

#### Scenario: Price differs on a chosen candidate

- **WHEN** a `needs_choice` line has printed 10900 cents and the user chooses a candidate with ERP price 11610 cents and the same unit
- **THEN** "Linha N: preço impresso R$ 109,00, preço do ERP R$ 116,10. Vale o preço do ERP." is shown for that line

### Requirement: Choosing a product for a line

A `needs_choice` line SHALL offer its candidates in the order received, each with code, description, unit, and ERP price, with none chosen in advance; inactive candidates SHALL be shown as "inativo" and cannot be chosen. Choosing a candidate whose unit matches SHALL include it in the draft with the line's quantity. Choosing a candidate whose unit does not match SHALL keep the line out of the draft and show "Unidade diferente". Choosing a candidate on a line whose quantity was not converted SHALL keep the line out of the draft and show "Quantidade não lida". The choice SHALL be changeable, SHALL send no request, and SHALL be usable by keyboard and screen reader like the customer choice.

#### Scenario: Choosing a candidate with the same unit

- **WHEN** a line with quantity 10 offers two active candidates and the user chooses the second
- **THEN** the second product enters the draft items with quantity 10 and no request is made

#### Scenario: Candidate with a different unit

- **WHEN** the user chooses a candidate marked with a different unit
- **THEN** the line shows "Unidade diferente" and the product does not enter the draft

#### Scenario: Chosen candidate on a line without quantity

- **WHEN** a line with written quantity "dez" offers two candidates and the user chooses one with the same unit
- **THEN** the line shows "Quantidade não lida" and the product does not enter the draft

#### Scenario: Inactive candidate

- **WHEN** a candidate is inactive
- **THEN** it is shown as "inativo" and cannot be chosen

### Requirement: Repeated products confirmed by the user

The draft items SHALL hold each product once, in the order of its first line, with the sum of the quantities of its lines, whether the lines were linked by the system or chosen by the user. A product coming from more than one line SHALL show the line numbers and the sum (for example "Linhas 3 e 5: 60 + 40 = 100", or "Linhas 1, 3 e 5: 10 + 20 + 30 = 60" for three lines) with a checkbox "Confirmo a soma". Changing a choice that affects a product SHALL clear that product's confirmation.

#### Scenario: Product written on two lines (São Francisco)

- **WHEN** lines 3 and 5 both link "P00047" with 60 and 40
- **THEN** "P00047" appears once with "Linhas 3 e 5: 60 + 40 = 100" and an unchecked "Confirmo a soma"

#### Scenario: Unchecking a confirmed sum

- **WHEN** the user unchecks "Confirmo a soma" after checking it
- **THEN** the sum is no longer confirmed and "Abrir na montagem" waits for it again

#### Scenario: Product written on three lines

- **WHEN** lines 1, 3, and 5 link the same product with 10, 20, and 30
- **THEN** it appears once with "Linhas 1, 3 e 5: 10 + 20 + 30 = 60"

#### Scenario: Sum created by a choice

- **WHEN** line 2 is linked to "P00050" with 20 and the user chooses "P00050" with 5 on line 6
- **THEN** "P00050" appears once with the sum 25 waiting for confirmation

#### Scenario: Choice changed after confirming

- **WHEN** the user confirmed that sum and then chooses another product on line 6
- **THEN** "P00050" goes back to a single line with 20 and needs no confirmation

### Requirement: Opening the draft in the order builder

The draft review SHALL offer "Abrir na montagem". It SHALL be available only when the customer is confirmed or chosen, that customer's check has status `ACTIVE`, every sum is confirmed, and the draft has at most 50 products (the order builder limit); otherwise the review SHALL say only the first missing condition, in this order: "Escolha o cliente.", "Cliente não encontrado: inclua o pedido pela montagem.", "Cliente não ativo: o pedido não pode ser criado.", "Confirme as somas dos produtos repetidos.", "O rascunho aceita até 50 produtos. Monte este pedido pela montagem.". Activating it SHALL create the draft for that customer with a new draft id, send the reviewed items (product and quantity) when there is at least one, and open `/pedidos/{id}/editar`. While it runs, the button SHALL show "Abrindo…", stay disabled, and keep that state for at least one animation cycle. It SHALL NOT send anything to the ERP. On failure the review SHALL stay, show a message chosen by the request that failed, and a retry SHALL reuse the same draft id. For the creation: "O cliente não está ativo. O rascunho não foi criado." (`409`) and "Cliente não encontrado na sua carteira. O rascunho não foi criado." (`404`). For the items, once the draft exists: "O rascunho foi criado sem os itens, que foram recusados. Analise o documento de novo: a nova tentativa usa o mesmo rascunho." (`400`: an inactive product or an amount out of range) and "O rascunho foi criado, mas já não aceita alterações. Confira-o em Meus pedidos." (`409`). The existing session handling for `401`, and "Não foi possível abrir o rascunho. Tente novamente." otherwise. Once the draft was created, a new analysis of the document SHALL keep its draft id for the same customer, so the next attempt fills that draft instead of creating another; for `401` no failure message SHALL be shown, because the session is already handled. A retry SHALL reuse the same draft id only for the same customer: after a failure, choosing another customer SHALL make the next attempt use a new draft id. While the draft opens, choosing another file and "Reanalisar" SHALL be disabled. When the user prefers reduced motion, the "Abrindo…" state SHALL end as soon as the requests end, with no minimum duration.

#### Scenario: Confirmed draft opens in the builder

- **WHEN** the confirmed customer is active, the sums are confirmed, and the user activates "Abrir na montagem"
- **THEN** the draft is created, its items are sent once with the reviewed products and quantities, and the page `/pedidos/{id}/editar` opens, with no request to send the order

#### Scenario: Sum not confirmed

- **WHEN** a repeated product's sum is not confirmed
- **THEN** "Abrir na montagem" is not available and "Confirme as somas dos produtos repetidos." is shown

#### Scenario: First missing condition only

- **WHEN** no customer is chosen and a sum is not confirmed
- **THEN** only "Escolha o cliente." is shown, and after choosing an active customer only "Confirme as somas dos produtos repetidos." is shown

#### Scenario: Inactive customer

- **WHEN** the confirmed customer's check is `BLOCKED`
- **THEN** "Abrir na montagem" is not available and "Cliente não ativo: o pedido não pode ser criado." is shown

#### Scenario: More than 50 products

- **WHEN** the draft would have 51 distinct products and the customer is active
- **THEN** "Abrir na montagem" is not available and "O rascunho aceita até 50 produtos. Monte este pedido pela montagem." is shown

#### Scenario: Items refused

- **WHEN** the draft is created and the items request answers `400`
- **THEN** "O rascunho foi criado sem os itens, que foram recusados. Analise o documento de novo: a nova tentativa usa o mesmo rascunho." is shown

#### Scenario: New analysis after the items were refused

- **WHEN** the items request answered `400`, the user analyzes the document again, and activates "Abrir na montagem" for the same customer
- **THEN** the creation request carries the same draft id as before, and no second draft is created

#### Scenario: Draft no longer editable

- **WHEN** the draft is created and the items request answers `409`
- **THEN** "O rascunho foi criado, mas já não aceita alterações. Confira-o em Meus pedidos." is shown, not the inactive customer message

#### Scenario: Customer not in the portfolio

- **WHEN** the creation request answers `404`
- **THEN** "Cliente não encontrado na sua carteira. O rascunho não foi criado." is shown

#### Scenario: No items linked

- **WHEN** every line is left for review and the customer is active
- **THEN** the draft is created without sending items and the builder opens

#### Scenario: Retry after a failure

- **WHEN** the items request fails with a network error and the user activates the button again
- **THEN** the draft is created with the same draft id and the items are sent again

#### Scenario: File choice and reanalysis blocked while opening

- **WHEN** the draft is opening and "Abrindo…" is shown
- **THEN** choosing another file and "Reanalisar" are disabled, and they work again if the opening fails

#### Scenario: Customer changed after a failure

- **WHEN** the items request fails, the user chooses another customer, and activates "Abrir na montagem" again
- **THEN** the draft is created for the new customer with a new draft id

#### Scenario: Session refused while opening

- **WHEN** the creation request answers `401`
- **THEN** the existing session handling runs and no failure message is shown

#### Scenario: Reduced motion

- **WHEN** the user prefers reduced motion and the requests end quickly
- **THEN** "Abrindo…" ends with them and the builder opens without a minimum wait

#### Scenario: Double click

- **WHEN** the user activates the button twice quickly
- **THEN** only one draft creation request is made

### Requirement: Pending lines shown in the order builder

When the builder opens from the draft review, it SHALL show above the draft a section "Itens do PDF para incluir" listing each line left out of the draft (not found, different unit, inactive, unread quantity, or product not chosen) with its line number, excerpt, written quantity and unit, and status, so the user can add them with the builder's product search. The list SHALL exist only for that navigation: it SHALL NOT be saved or sent, and it SHALL be gone after a reload or when the builder is opened another way. With no line left out, no section SHALL be shown.

#### Scenario: Cable in meters carried to the builder (Timbaúba)

- **WHEN** the user opens the draft from a review where line 2 is "Unidade diferente"
- **THEN** the builder shows "Itens do PDF para incluir" with line 2, its excerpt, and "Unidade diferente"

#### Scenario: Gone after reload

- **WHEN** the user reloads the builder page
- **THEN** the pending section is not shown and no request carries it

#### Scenario: Nothing pending

- **WHEN** every line entered the draft
- **THEN** the builder shows no pending section
