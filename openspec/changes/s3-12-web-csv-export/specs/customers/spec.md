## ADDED Requirements

### Requirement: Customer list Excel export link

The customer search screen SHALL offer a link named "Exportar Excel" that downloads, as an Excel (.xlsx) file, the list the person is looking at. The link SHALL be an ordinary link, operated like any other link and by keyboard, with a visible focus indicator. Its address SHALL be `/api/v1/customers/export` on the API address the application uses for its other requests, with the query `q` set to the search text applied to the list on screen. When no text is applied, the address SHALL carry no `q`. The link SHALL change whenever the applied text changes, and SHALL be offered only while the screen shows at least one customer: not while the list is loading, after a failure, or when no customer was found. A role that cannot open the screen SHALL NOT be offered the link.

#### Scenario: The list of customers is exported without a text

- **WHEN** a signed-in `SELLER` opens "Clientes" and the list of customers is shown
- **THEN** the link "Exportar Excel" is offered and its address is `/api/v1/customers/export` on the API address, with no `q`

#### Scenario: A search is exported with its text

- **WHEN** the person searches for "maracatu" and the matching customers are shown
- **THEN** the address of "Exportar Excel" carries `q=maracatu`

#### Scenario: The link follows the search

- **WHEN** the person changes the search from "maracatu" to "aroeira" and the new results are shown, and then clears the search and the list is shown again
- **THEN** the address carries `q=aroeira` for the second search and no `q` for the cleared one, never the text of the earlier search

#### Scenario: A text that is too short keeps what is on screen

- **WHEN** the person has "maracatu" applied and types one character in its place
- **THEN** the results of "maracatu" stay on screen and the address still carries `q=maracatu`

#### Scenario: The text is encoded in the address

- **WHEN** the applied text is "Bar & Café 100%"
- **THEN** the address carries that text encoded as a query value, so the server receives exactly "Bar & Café 100%"

#### Scenario: No link without a list to export

- **WHEN** the screen is loading its first answer, a search failed, or the search found no customer
- **THEN** no link "Exportar Excel" is offered

#### Scenario: The link is a download link

- **WHEN** the link "Exportar Excel" is offered
- **THEN** it is a link, reachable with the Tab key and activated with Enter, and it asks the browser to save the answer as a file

#### Scenario: A role without access has no link

- **WHEN** an `ADMIN` user opens "Clientes"
- **THEN** the screen says "Você não tem acesso a esta página" and offers no link "Exportar Excel"
