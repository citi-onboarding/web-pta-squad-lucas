## ADDED Requirements

### Requirement: Time of the last ERP reading

The card SHALL tell when the customer was last read from the ERP, in the browser's time zone as `dd/mm/aaaa hh:mm`, from the `erpRefreshedAt` field of the card answer. When that field is `null`, the card SHALL say that no reading time is recorded instead of showing a date. The field MUST be present in every card answer, both when the card is opened and after a refresh; an answer without it, or with a value that is not an ISO date-time with `Z` or a numeric offset, SHALL be treated as an answer outside the contract.

#### Scenario: Time of the reading

- **WHEN** a card is opened with `erpRefreshedAt` set to `2026-12-10T15:30:00Z`
- **THEN** the card shows that instant as `dd/mm/aaaa hh:mm` in the browser's time zone, in the same format as the other date-times of the application

#### Scenario: Never read with a recorded time

- **WHEN** a card is opened with `erpRefreshedAt` as `null`
- **THEN** the card says that no reading time is recorded and shows no date

#### Scenario: Field missing or malformed

- **WHEN** the card answer has no `erpRefreshedAt`, or it is not a date-time with `Z` or a numeric offset
- **THEN** the card failure message is shown and no partial card is drawn

### Requirement: Refresh the customer from the ERP

The card SHALL offer a "Atualizar" action that asks the server to read the customer from the ERP, with no request body. While the request is in flight the action SHALL be unavailable and labelled "Atualizando…", for as long as the answer takes, and a second request for the same customer SHALL NOT be sent by activating it again. The request SHALL NOT be cancelled by the web before 4 minutes, because a refresh can take close to 2 minutes. When the server answers `200`, the card SHALL show the values of that answer, including the new `erpRefreshedAt`, without the person reopening the card, and no failure message SHALL remain.

#### Scenario: Refresh succeeds

- **WHEN** the person activates "Atualizar" and the server answers `200` with a card holding new credit values and a new `erpRefreshedAt`
- **THEN** the card shows the new values and the new time, and the action is available again with its original label

#### Scenario: Refresh in flight

- **WHEN** the person activates "Atualizar" and the answer is not back
- **THEN** the action reads "Atualizando…", is marked unavailable, and the current card values stay on screen

#### Scenario: Activated again while in flight

- **WHEN** the action is activated again before the answer
- **THEN** no second request is sent

#### Scenario: A slow answer

- **WHEN** the server takes 2 minutes to answer
- **THEN** the action stays unavailable with "Atualizando…" during all that time, and the answer is shown when it arrives

#### Scenario: Request without a body

- **WHEN** the refresh request is sent
- **THEN** it has no body and goes to the customer's own address under `api/v1/customers/`

#### Scenario: Answer outside the contract

- **WHEN** the refresh answer does not match the card contract
- **THEN** a generic failure message is shown, the current card stays on screen and no partial values are drawn

### Requirement: Refresh failures keep the current card

When a refresh fails, the card SHALL keep showing its current values and SHALL show a short message chosen only from the kind of failure; text sent by the server SHALL NOT be shown, and no customer data of a failed answer SHALL be drawn. For `502` and `503` the message SHALL be "Não foi possível atualizar agora. Mostrando dados de" followed by the date-time of `erpRefreshedAt`, or only "Não foi possível atualizar agora." when it is `null`. For `404` the message SHALL be "Este cliente não está mais disponível para você". For `400`, `500`, any other status and a connection failure, the message SHALL be a generic one, "Não foi possível atualizar o cliente.". After a failure the action SHALL be available again so that the person can try again, and a later successful refresh SHALL remove the message. A `409` is not part of the contract and SHALL receive no special treatment.

#### Scenario: ERP did not answer

- **WHEN** the server answers `503` to a refresh of a card with `erpRefreshedAt` set to `2026-12-10T15:30:00Z`
- **THEN** the card keeps its values and shows "Não foi possível atualizar agora. Mostrando dados de" with that date-time, and the action is available again

#### Scenario: Other failure reading the ERP

- **WHEN** the server answers `502` to a refresh
- **THEN** the same message as for `503` is shown and the current values stay

#### Scenario: Failure with no recorded time

- **WHEN** the answer is `502` or `503` and the card's `erpRefreshedAt` is `null`
- **THEN** "Não foi possível atualizar agora." is shown without a date

#### Scenario: Customer left the portfolio

- **WHEN** the answer is `404`
- **THEN** "Este cliente não está mais disponível para você" is shown, whatever text the server sent, and no other customer data is added to the card

#### Scenario: Malformed identifier or unexpected server error

- **WHEN** the answer is `400` or `500`
- **THEN** "Não foi possível atualizar o cliente." is shown, with no text from the server, and the current values stay

#### Scenario: Connection failure

- **WHEN** the request fails with no answer from the server
- **THEN** "Não foi possível atualizar o cliente." is shown and the current values stay

#### Scenario: Server text

- **WHEN** a failed refresh answer carries a title, a detail or a message
- **THEN** none of them is shown

#### Scenario: Success after a failure

- **WHEN** a refresh fails and the person then refreshes again and the server answers `200`
- **THEN** the failure message is gone and the new values are shown

#### Scenario: Session or access refused

- **WHEN** the refresh answer is `401` or `403`
- **THEN** no customer data is shown and the session is checked again, as for any other card failure

#### Scenario: No special treatment for 409

- **WHEN** the refresh answer is `409`
- **THEN** the generic failure message is shown, as for any status outside the contract

### Requirement: Long refresh through the web server

The web server that delivers the application SHALL keep a refresh request (`POST api/v1/customers/{id}/refresh`) open for up to 5 minutes while the backend works, and SHALL pass the backend's answer on unchanged. Every other `api/` address SHALL keep its current wait of 60 seconds.

#### Scenario: Backend answers after 90 seconds

- **WHEN** the backend answers a refresh request after 90 seconds
- **THEN** the browser receives that answer and not a gateway timeout

#### Scenario: Other addresses

- **WHEN** a request to any other `api/` address, such as the card or the search, waits more than 60 seconds for the backend
- **THEN** the web server ends it with its usual gateway timeout

### Requirement: Refresh message is announced

The refresh outcome message SHALL be announced to screen readers without moving the keyboard focus, and the action SHALL stay reachable by keyboard and keep the focus while it is unavailable. The card with the action and the message SHALL have no WCAG A or AA violation reported by axe and SHALL NOT scroll the page horizontally at 390 pixels.

#### Scenario: Keyboard

- **WHEN** a person uses only the keyboard to activate "Atualizar"
- **THEN** the action keeps the focus during the refresh and the outcome message is announced

#### Scenario: Narrow screen and accessibility check

- **WHEN** the card is shown at 390 pixels, with a refresh message
- **THEN** the page does not scroll horizontally and axe reports no violation
