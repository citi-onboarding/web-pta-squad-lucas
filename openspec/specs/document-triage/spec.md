# document-triage Specification

## Purpose

Lets a portal user send one PDF for automatic triage and check, beside the document itself, the proposed type, customer, notes, and steps before anything is done with them.

## Requirements

### Requirement: Triage screen

The page `/triagem` SHALL show, under the heading "Triagem de documentos", a way to choose one PDF file and an action to send it, instead of the "Em construção" placeholder. Which roles can open the page SHALL remain as defined by the role menu.

#### Scenario: Allowed role opens the page

- **WHEN** a `SELLER` or `MANAGER` user opens `/triagem`
- **THEN** the page shows the heading, the file choice, and the send action, and no "Em construção" text

#### Scenario: Role without the page

- **WHEN** a `FINANCE` or `ADMIN` user opens `/triagem`
- **THEN** the page shows "Você não tem acesso a esta página" and no file choice

### Requirement: File checked before sending

The system SHALL send only a single file that is a PDF, by its declared type or its `.pdf` name in any letter case, and is at most 10 MiB (10 485 760 bytes). Otherwise it MUST NOT send any request and SHALL explain why: "Escolha um arquivo PDF." or "O arquivo excede o limite de 10 MiB.". A file that is neither a PDF nor within the limit SHALL get "Escolha um arquivo PDF.". Without a chosen file nothing SHALL be sent. The content of the file SHALL be judged by the server only.

#### Scenario: Not a PDF

- **WHEN** the user chooses a PNG image and asks to send it
- **THEN** "Escolha um arquivo PDF." is shown and no request is made

#### Scenario: Uppercase name

- **WHEN** the user sends `ORDER.PDF` with no declared type
- **THEN** the file is sent

#### Scenario: Not a PDF and over the limit

- **WHEN** the user chooses a file that is not a PDF and has more than 10 485 760 bytes
- **THEN** only "Escolha um arquivo PDF." is shown and no request is made

#### Scenario: Over the limit

- **WHEN** the user chooses a PDF of 10 485 761 bytes
- **THEN** "O arquivo excede o limite de 10 MiB." is shown and no request is made

#### Scenario: Exactly the limit

- **WHEN** the user sends a PDF of exactly 10 485 760 bytes
- **THEN** the file is sent

#### Scenario: Nothing chosen

- **WHEN** no file is chosen
- **THEN** no request can be made

### Requirement: Sending one document

The system SHALL send the file as the only part, named `file`, of a `multipart/form-data` request with the session. While the answer is pending it SHALL announce that the document is being analyzed and that this can take about a minute, and MUST NOT send a second request. It SHALL wait up to 70 seconds and MUST NOT repeat a request on its own.

#### Scenario: Upload content

- **WHEN** the user sends a valid PDF
- **THEN** one `POST` to the triage operation carries a `multipart/form-data` body with that file in the field `file`

#### Scenario: Pending triage

- **WHEN** the answer has not arrived
- **THEN** the progress message is announced and the send action is unavailable

#### Scenario: Slow answer within the limit

- **WHEN** the answer arrives after 60 seconds
- **THEN** it is shown and no timeout failure appears

#### Scenario: No answer in time

- **WHEN** no answer arrives within 70 seconds
- **THEN** a failure message is shown and no further request is made by itself

### Requirement: Classification result

On success the system SHALL show the document type as "Pedido" (`order`), "Contrato" (`contract`), or "Outro documento" (`other`), together with the reason received. It SHALL state that this is a proposal to be checked and that nothing was saved.

#### Scenario: Order

- **WHEN** the answer classifies the document as `order`
- **THEN** "Pedido" and the reason are shown with the proposal notice

#### Scenario: Contract and other

- **WHEN** the answer classifies the document as `contract` or `other`
- **THEN** "Contrato" or "Outro documento" respectively is shown with the reason

### Requirement: Customer outcome

The system SHALL show the customer outcome received, with each customer's name, ERP code, and CNPJ formatted as `00.000.000/0000-00`; a CNPJ value that is not exactly 14 digits SHALL be shown as received. For `confirmed` it SHALL show the one customer as confirmed by CNPJ. For `needs_choice` it SHALL say that a person must choose and offer every option in the order received for choosing, with none chosen in advance. For `not_found` it SHALL say that no customer was found. It MUST NOT offer to save or confirm a customer.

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

### Requirement: Choosing among customer options

When the outcome is `needs_choice`, the person SHALL be able to choose exactly one of the options and to change that choice. The system SHALL then show the chosen customer's name, ERP code, and formatted CNPJ under "Cliente escolhido", with the notice "A escolha vale apenas nesta tela e não foi salva.". A chosen customer MUST NOT be presented as confirmed by CNPJ. Choosing MUST NOT send any request and MUST NOT change the classification, reason, notes, or steps. The other outcomes SHALL offer no choice.

#### Scenario: Choosing an option

- **WHEN** the user chooses the second of three options
- **THEN** that customer is shown as chosen with the notice, it is not presented as confirmed, and no request is made

#### Scenario: Changing the choice

- **WHEN** the user then chooses the third option
- **THEN** only the third customer is shown as chosen

#### Scenario: Single option

- **WHEN** the outcome is `needs_choice` with one option
- **THEN** it is offered and is not chosen until the user chooses it

#### Scenario: Other outcomes

- **WHEN** the outcome is `confirmed` or `not_found`
- **THEN** no choice is offered

#### Scenario: Reload after choosing

- **WHEN** the page is reloaded after a choice
- **THEN** the choice, the result, and the document are gone and no request is repeated

### Requirement: Choice usable by keyboard and screen reader

The options SHALL be one group of single-selection controls named "Escolha o cliente". Each control's accessible name SHALL include the customer's name, ERP code, and formatted CNPJ. The group SHALL be reachable with Tab; arrow keys SHALL move the selection within it and Space SHALL select the focused option. Focus SHALL be visible and MUST stay on the control after choosing. The chosen customer SHALL be announced without moving focus.

#### Scenario: Keyboard only

- **WHEN** the user tabs to the group, presses Space, and then an arrow key
- **THEN** the first option and then the next one become chosen, and focus stays in the group

#### Scenario: Announcement

- **WHEN** an option is chosen
- **THEN** a status message with "Cliente escolhido" and the customer's name is announced

#### Scenario: Options with the same name

- **WHEN** two options have the same customer name
- **THEN** their accessible names differ by ERP code and CNPJ

### Requirement: Document shown beside the result

From the moment a file passes the file check, the system SHALL show that file, as selected on the device, in a region named "Documento enviado" with the file name. It SHALL remain while the answer is pending, with the result and steps, and after a failure. On wide screens it SHALL be beside the result and steps; on narrow screens, below them. The file MUST be displayed only as a PDF, whatever type it declares, and never interpreted as a web page. Showing it MUST NOT send any request. A refused file SHALL NOT be shown.

#### Scenario: Accepted file

- **WHEN** the user chooses an accepted PDF
- **THEN** the region shows that file's name and content, before any request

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

### Requirement: Browser that cannot display the PDF

When the browser reports that it cannot display PDF files inside a page, the region SHALL show the file name and "Este navegador não consegue mostrar o PDF aqui. Abra o arquivo no seu dispositivo para conferir." instead of an empty area. Sending, the result, and the choice SHALL work as usual. A damaged file in a browser that can display PDFs is left to that browser's own error display.

#### Scenario: No inline PDF support

- **WHEN** the browser reports no inline PDF display and the user chooses an accepted PDF
- **THEN** the message and file name are shown, no empty viewer appears, and the file can still be sent

### Requirement: Notes and step by step

The system SHALL list the notes received and the steps received, in order, each step labelled "Leitura" (`read`), "Consulta" (`query`), or "Conclusão" (`conclusion`). With no notes it SHALL say "Nenhuma observação.". All text received, including reason, notes, and step descriptions, SHALL be shown as plain text and never interpreted as markup or links.

#### Scenario: Notes and steps

- **WHEN** the answer has two notes and steps of the three kinds
- **THEN** both notes and all steps are shown in order with their labels

#### Scenario: No notes

- **WHEN** the answer has no notes
- **THEN** "Nenhuma observação." is shown

#### Scenario: Markup in a note

- **WHEN** a note contains HTML markup
- **THEN** the markup appears literally as text

### Requirement: Failure messages by status

On failure the system SHALL announce a message chosen only from the kind of failure and MUST NOT show text sent by the server:

| Failure                                         | Message                                                                         |
| ----------------------------------------------- | ------------------------------------------------------------------------------- |
| `400`                                           | Não foi possível enviar o arquivo. Escolha um único PDF e tente novamente.      |
| `401`                                           | Sua sessão terminou. Entre novamente.                                           |
| `403`                                           | Seu perfil não tem permissão para fazer a triagem.                              |
| `413`                                           | O arquivo excede o limite de 10 MiB.                                            |
| `422`                                           | Não foi possível ler este arquivo                                               |
| `502`                                           | Não foi possível concluir a triagem. Tente novamente.                           |
| `503`                                           | A triagem não está disponível neste ambiente.                                   |
| `504`                                           | A triagem demorou além do limite. Tente novamente.                              |
| Other status, or an answer outside the contract | O servidor não conseguiu responder corretamente. Tente novamente em instantes.  |
| No connection or no answer in time              | Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente. |

The user SHALL be able to send again or choose another file after a failure. A `401` SHALL also make the application check the session again.

#### Scenario: Each listed status

- **WHEN** the server answers any status in the table with a different text in its body
- **THEN** the message of the table is shown and the server text is not

#### Scenario: Unlisted failure

- **WHEN** the server answers `429` or `500`, sends a `200` outside the contract, or cannot be reached
- **THEN** the corresponding general message is shown

#### Scenario: Session ended

- **WHEN** the answer is `401` and the session no longer exists
- **THEN** the session is checked again and the sign-in screen is shown

#### Scenario: Empty required text

- **WHEN** a `200` answer has an empty reason or an empty step description
- **THEN** it is treated as an answer outside the contract

#### Scenario: Retry after failure

- **WHEN** a triage failed and the user sends again
- **THEN** a new request is made and the earlier message is removed

### Requirement: Result belongs to the chosen file

Choosing another file or sending again SHALL remove the previous result, failure, and customer choice. Choosing another file SHALL also replace the shown document; sending the same file again SHALL keep it shown. The system SHALL release the temporary access it created to show a file once that file is replaced or the screen is left. The file, the result, and the choice MUST NOT be kept after leaving the page or signing out, and MUST NOT be written to browser storage, the address, or logs.

#### Scenario: Another file chosen

- **WHEN** a result is shown and the user chooses another file
- **THEN** the earlier result, choice, and document are no longer shown, and access to the earlier document is released

#### Scenario: Sending again

- **WHEN** a customer is chosen and the user sends the same file again
- **THEN** the choice and result are removed and the document stays shown

#### Scenario: Leaving and returning

- **WHEN** the user leaves the page after a result and returns
- **THEN** access to the document was released, the page is empty, and no request is repeated

### Requirement: Usable on small screens and with assistive technology

The page SHALL have no horizontal page scroll at 390 px and no automatically detectable WCAG 2.1 A or AA violation, before sending, with a result, with a choice pending and made, and with a failure. The whole flow SHALL be operable by keyboard, and focus MUST be able to leave the shown document. The content drawn by the browser's own PDF viewer is outside this check.

#### Scenario: Narrow screen with a long result

- **WHEN** a result with long names, options, notes, steps, and a long file name is viewed at 390 px
- **THEN** there is no horizontal page scroll and no detected violation

### Requirement: File choice states and accessibility

The file choice SHALL keep the visible label "Arquivo PDF" and SHALL remain one native file control with that name, reachable with Tab and opened with Enter or Space, with a visible focus indication on the area drawn for it. Dropping a file on that area SHALL choose it.

With no file chosen, a dashed area SHALL show "Escolher arquivo", "Nenhum arquivo escolhido." and "Envie um PDF de até 10 MB.", where the number follows the size limit used by the file check. With an accepted file, a card SHALL replace the area and show the file name (shortened with an ellipsis when it does not fit, in full on hover), its size, and "Trocar", which opens the file chooser again. With a file that fails the file check, the system SHALL show no card: the dashed area SHALL show the file name in place of "Nenhum arquivo escolhido.". The refusal message and when it appears are unchanged.

Sizes SHALL be written in pt-BR: below 1 048 576 bytes in KB of 1 024 bytes, rounded up to a whole number; otherwise in MB of 1 048 576 bytes, with at most one decimal.

#### Scenario: Nothing chosen yet

- **WHEN** the page opens
- **THEN** the area shows "Escolher arquivo", "Nenhum arquivo escolhido." and "Envie um PDF de até 10 MB."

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
