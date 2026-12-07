## ADDED Requirements

### Requirement: Analysis in progress and opening of the review

While the answer is pending, the file choice and the document SHALL give way to a section named "Análise do documento" that announces "Analisando documento" and "Isso pode levar cerca de um minuto." with the file name, and shows three modules, "Tipo de documento", "Cliente" and "Pontos de atenção", empty and claiming nothing. When the answer arrives the modules SHALL show what it holds (the type label; the confirmed customer's name, "N clientes possíveis" or "Sem correspondência"; "N pontos de atenção", "1 ponto de atenção" or "Nenhuma observação") with "Documento analisado" and "Proposta pronta para conferência", and the review SHALL open by itself 700 ms later, at once with reduced motion. A failure SHALL return to the file choice with the document and the failure message. The picture SHALL follow the request and never drive it.

#### Scenario: Pending analysis

- **WHEN** the user sends an accepted PDF and the answer has not arrived
- **THEN** "Análise do documento" announces "Analisando documento" and the file name, the modules are empty, and no file choice or send action is offered

#### Scenario: Answer arrives

- **WHEN** the answer classifies the document as `order` with one confirmed customer and two notes
- **THEN** the modules show "Pedido", the customer's name and "2 pontos de atenção", "Documento analisado" is announced, and 700 ms later the review is shown with no action from the user

#### Scenario: Reduced motion

- **WHEN** a user who prefers reduced motion receives an answer
- **THEN** the review is shown at once

#### Scenario: Failure during the analysis

- **WHEN** the triage fails while the analysis is shown
- **THEN** the file choice returns with the chosen document and the failure message

### Requirement: Review workspace

With a proposal on screen the page SHALL become one workspace: a navy bar with the file, its state, "Abrir em nova aba" (when the browser can display PDFs), "Trocar" and "Reanalisar", then the document and the proposal side by side on wide screens, each scrolling on its own, and the document above the proposal on narrow screens. "Reanalisar" SHALL send the same file again and "Trocar" SHALL open the file chooser. "Abrir em nova aba" SHALL open the chosen file as a PDF from the device, with no request to the server.

#### Scenario: Wide review

- **WHEN** a proposal is shown at 1280 px
- **THEN** the bar shows the file and "Proposta pronta para conferência", and the document and "Proposta de triagem" are side by side and scroll independently

#### Scenario: Analyse again

- **WHEN** the user activates "Reanalisar"
- **THEN** a new request is made for the same file and the earlier proposal is removed

### Requirement: Document viewer tools

The document SHALL be drawn by the portal's own viewer, loaded only on this page, which shows "Carregando documento…" until the first page is ready and then fits the page to the width. A toolbar named "Ferramentas do documento" SHALL offer "Página anterior", "Próxima página", a page field named "Página" with the page count, "Diminuir zoom", "Aumentar zoom", "Buscar no documento", "Realçar texto", "Desenhar", "Adicionar texto", "Desfazer marcação", "Refazer marcação" and "Ampliar documento" ("Sair da tela cheia" while expanded). The search SHALL show "N de M" or "Sem resultados", move with "Resultado anterior" and "Próximo resultado", and close with "Fechar busca" or Escape. Each marking tool SHALL report whether it is on. Marks SHALL exist only on the screen: whenever a tool is on or there is a mark to undo the viewer SHALL say "As marcações ficam só nesta tela. Nada foi salvo nem enviado.", and marks MUST NOT be sent, saved, written to browser storage or kept after the file is replaced or the page is left. Content of the PDF, such as embedded scripts or font programs, MUST NOT be evaluated as code in the portal.

#### Scenario: Navigate and zoom

- **WHEN** a three-page PDF is shown and the user types 3 in "Página" and presses Enter, then "Aumentar zoom"
- **THEN** page 3 is shown larger and "Página anterior" is available

#### Scenario: Search the document

- **WHEN** the user searches for a word found twice
- **THEN** "1 de 2" is shown and "Próximo resultado" moves to the second match

#### Scenario: Marks stay on screen

- **WHEN** the user draws on the page and then undoes it with "Desfazer marcação"
- **THEN** the notice that nothing was saved is shown, "Refazer marcação" becomes available, and no request is made

#### Scenario: Hostile PDF content

- **WHEN** the user chooses a PDF with an embedded script and a crafted font program
- **THEN** the document is shown and nothing in it runs as code in the portal

## MODIFIED Requirements

### Requirement: Triage screen

The page `/triagem` SHALL show, under the heading "Triagem de documentos" and the text "Envie um documento para análise e classificação.", a section "Nova triagem" with a way to choose one PDF file, a state line and an action "Enviar para triagem", instead of the "Em construção" placeholder. The state line SHALL read "Aguardando documento", "Arquivo pronto para envio", "Arquivo selecionado" (a file that fails the check), "Arquivo recusado", "Triagem não concluída" or "Proposta pronta para conferência", always as words. Which roles can open the page SHALL remain as defined by the role menu.

#### Scenario: Allowed role opens the page

- **WHEN** a `SELLER` or `MANAGER` user opens `/triagem`
- **THEN** the page shows the heading, the file choice, "Aguardando documento" and the send action, and no "Em construção" text

#### Scenario: Role without the page

- **WHEN** a `FINANCE` or `ADMIN` user opens `/triagem`
- **THEN** the page shows "Você não tem acesso a esta página" and no file choice

### Requirement: Sending one document

The system SHALL send the file as the only part, named `file`, of a `multipart/form-data` request with the session. While the answer is pending it SHALL announce that the document is being analyzed and that this can take about a minute, as defined by "Analysis in progress and opening of the review", and MUST NOT send a second request. It SHALL wait up to 70 seconds and MUST NOT repeat a request on its own.

#### Scenario: Upload content

- **WHEN** the user sends a valid PDF
- **THEN** one `POST` to the triage operation carries a `multipart/form-data` body with that file in the field `file`

#### Scenario: Pending triage

- **WHEN** the answer has not arrived
- **THEN** the progress message is announced and no send action is available

#### Scenario: Slow answer within the limit

- **WHEN** the answer arrives after 60 seconds
- **THEN** it is shown and no timeout failure appears

#### Scenario: No answer in time

- **WHEN** no answer arrives within 70 seconds
- **THEN** a failure message is shown and no further request is made by itself

### Requirement: Classification result

On success the system SHALL show, in a section named "Proposta de triagem", the notice "Esta é uma proposta para você conferir. Nada foi salvo.", the document type as "Pedido" (`order`), "Contrato" (`contract`), or "Outro documento" (`other`), and the reason received under "Justificativa", closed by default and opened by keyboard. The section SHALL end with the customer state in words, as defined by "Customer outcome", followed by "Nada foi salvo.".

#### Scenario: Order

- **WHEN** the answer classifies the document as `order`
- **THEN** "Pedido" is shown with the proposal notice, and opening "Justificativa" shows the reason

#### Scenario: Contract and other

- **WHEN** the answer classifies the document as `contract` or `other`
- **THEN** "Contrato" or "Outro documento" respectively is shown, with the reason under "Justificativa"

### Requirement: Customer outcome

The system SHALL show the customer outcome received, with each customer's name, ERP code, and CNPJ formatted as `00.000.000/0000-00`; a CNPJ value that is not exactly 14 digits SHALL be shown as received. For `confirmed` it SHALL show "Correspondência automática · confirmado pelo CNPJ" and the one customer under "Cliente confirmado pelo CNPJ:". For `needs_choice` it SHALL show "Conferência necessária · sem correspondência automática", say "Uma pessoa deve escolher o cliente entre as opções:" and offer every option in the order received for choosing, with none chosen in advance. For `not_found` it SHALL show "Sem correspondência" and "Cliente não encontrado.". The end of the proposal SHALL read "Cliente: correspondência automática.", "Cliente: aguardando escolha.", "Cliente: seleção manual." after a choice, or "Cliente: sem correspondência.". It MUST NOT offer to save or confirm a customer.

#### Scenario: Confirmed

- **WHEN** the outcome is `confirmed`
- **THEN** that customer's name, ERP code, and formatted CNPJ are shown as confirmed, and the end reads "Cliente: correspondência automática. Nada foi salvo."

#### Scenario: Choice needed

- **WHEN** the outcome is `needs_choice` with three options
- **THEN** the three customers are offered in order, with the statement that a person must choose, none is chosen, none is presented as confirmed, and the end reads "Cliente: aguardando escolha."

#### Scenario: CNPJ that is not 14 digits

- **WHEN** a customer's CNPJ is not exactly 14 digits
- **THEN** it is shown unchanged and the rest of the result is shown normally

#### Scenario: Not found

- **WHEN** the outcome is `not_found`
- **THEN** "Cliente não encontrado." is shown and no customer is listed

#### Scenario: Choice made

- **WHEN** the user chooses one of the options
- **THEN** a status announces "Cliente escolhido · seleção manual" with the chosen customer and "A escolha vale apenas nesta tela e não foi salva.", and the end reads "Cliente: seleção manual. Nada foi salvo."

### Requirement: Document shown beside the result

From the moment a file passes the file check, the system SHALL show that file, as selected on the device, in a region named "Documento original": before sending, beside the "Nova triagem" section on wide screens with the file name and "Abrir em nova aba"; after an answer, in the review workspace; and after a failure, beside the file choice again. While the answer is pending the document SHALL give way to the analysis picture. The file MUST be displayed only as a PDF, whatever type it declares, and never interpreted as a web page. Showing it MUST NOT send the file or make any request to the server; only the viewer's own code is loaded from the portal. A refused file SHALL NOT be shown.

#### Scenario: Accepted file

- **WHEN** the user chooses an accepted PDF
- **THEN** the region shows that file's name and content, before any triage request

#### Scenario: Beside the result

- **WHEN** a result is shown on a wide screen
- **THEN** the document and the result with its steps are visible side by side

#### Scenario: After a failure

- **WHEN** the triage fails
- **THEN** the chosen document is still shown

#### Scenario: Refused file

- **WHEN** the user chooses a file that is not a PDF or is over the limit
- **THEN** no document is shown, including any earlier one

#### Scenario: Misdeclared content

- **WHEN** a file named `.pdf` declares another type, such as `text/html`
- **THEN** it is handled only as a PDF and nothing in it runs as a page

#### Scenario: While the analysis runs

- **WHEN** the answer is pending
- **THEN** the analysis picture is shown with the file name in place of the document, and the document returns with the review or after a failure

### Requirement: Browser that cannot display the PDF

The portal's viewer SHALL show the PDF whether or not the browser can display PDF files inside a page. When the portal's viewer cannot open the file, the region SHALL fall back to the browser's own PDF display; when the browser also reports that it cannot display PDF files inside a page, the region SHALL show the file name and "Este navegador não consegue mostrar o PDF aqui. Abra o arquivo no seu dispositivo para conferir." instead of an empty area. Sending, the result, and the choice SHALL work as usual. A damaged file shown by the browser's own display is left to that browser's own error display.

#### Scenario: No inline PDF support

- **WHEN** the browser reports no inline PDF display and the user chooses an accepted PDF
- **THEN** the portal's viewer shows the document, no empty viewer appears, and the file can still be sent

#### Scenario: Portal viewer fails

- **WHEN** the portal's viewer cannot open an accepted PDF in a browser that can display PDFs
- **THEN** the browser's own display shows the file in the region

#### Scenario: Both displays unavailable

- **WHEN** the portal's viewer cannot open the file and the browser reports no inline PDF display
- **THEN** the message and file name are shown, and the file can still be sent

### Requirement: Notes and step by step

The system SHALL list the notes received under "Pontos de atenção" as a plain list with markers, not inside a highlighted box, and the steps received, in order, under "Passo a passo", closed by default, each step labelled "Leitura" (`read`), "Consulta" (`query`), or "Conclusão" (`conclusion`). With no notes it SHALL say "Nenhuma observação.". All text received, including reason, notes, and step descriptions, SHALL be shown as plain text and never interpreted as markup or links.

#### Scenario: Notes and steps

- **WHEN** the answer has two notes and steps of the three kinds and the user opens "Passo a passo"
- **THEN** both notes and all steps are shown in order with their labels

#### Scenario: No notes

- **WHEN** the answer has no notes
- **THEN** "Nenhuma observação." is shown

#### Scenario: Markup in a note

- **WHEN** a note contains HTML markup
- **THEN** the markup appears literally as text

### Requirement: Usable on small screens and with assistive technology

The page SHALL have no horizontal page scroll at 390 px and no automatically detectable WCAG 2.1 A or AA violation, before sending, during the analysis, with a result, with a choice pending and made, and with a failure, in the light and the dark appearance. The whole flow, the viewer toolbar included, SHALL be operable by keyboard, and focus MUST be able to leave the shown document. The page content drawn inside the viewer is outside this check.

#### Scenario: Narrow screen with a long result

- **WHEN** a result with long names, options, notes, steps, and a long file name is viewed at 390 px
- **THEN** there is no horizontal page scroll and no detected violation

### Requirement: File choice states and accessibility

The file choice SHALL keep the label "Arquivo PDF", now read only by assistive technology because the drawn area names the action, and SHALL remain one native file control with that name, reachable with Tab and opened with Enter or Space, with a visible focus indication on the area drawn for it. Dropping a file on that area SHALL choose it; while a file is dragged over it the area SHALL read "Solte o PDF para adicionar". A file dropped elsewhere on the page SHALL also be chosen, instead of the browser leaving the portal to open it, except while an answer is pending.

With no file chosen, a dashed area SHALL show "Arraste seu documento até aqui", "ou selecione um arquivo do seu computador", "Escolher arquivo" and "Formato PDF · Até 10 MB", where the number follows the size limit used by the file check. With an accepted file, a card SHALL replace the area and show the file name (shortened with an ellipsis when it does not fit, in full on hover), its size, and "Trocar", which opens the file chooser again. With a file that fails the file check, the system SHALL show no card: the dashed area SHALL show the file name in place of "Arraste seu documento até aqui". The refusal message and when it appears are unchanged.

Sizes SHALL be written in pt-BR: below 1 048 576 bytes in KB of 1 024 bytes, rounded up to a whole number; otherwise in MB of 1 048 576 bytes, with at most one decimal.

#### Scenario: Nothing chosen yet

- **WHEN** the page opens
- **THEN** the area shows "Arraste seu documento até aqui", "Escolher arquivo" and "Formato PDF · Até 10 MB"

#### Scenario: Accepted file card

- **WHEN** the user chooses an accepted PDF of 1 536 bytes
- **THEN** a card shows its name, "2 KB" and "Trocar", and the empty area texts are gone

#### Scenario: Size in megabytes

- **WHEN** the user chooses an accepted PDF of 2 621 440 bytes
- **THEN** the card shows "2,5 MB"

#### Scenario: Refused file has no card

- **WHEN** the user chooses a file that is not a PDF or is over the limit, and asks to send it
- **THEN** the area shows its name, no card or "Trocar" appears, and the existing refusal message is shown

#### Scenario: Keyboard and label

- **WHEN** the user tabs through the page
- **THEN** the control named "Arquivo PDF" receives focus, and no other control is added for choosing the file

#### Scenario: Drop beside the area

- **WHEN** no answer is pending and the user drops a PDF on the page outside the dashed area
- **THEN** the file is chosen and the page stays open
