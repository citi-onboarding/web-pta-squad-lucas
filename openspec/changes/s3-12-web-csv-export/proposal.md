## Why

Sellers, managers and finance users read the customer list on "Clientes", and sellers and managers read their orders on "Meus pedidos", but none of them can take that data into a spreadsheet. The back end is adding two export routes (back end change of the same task, S3-12, another repository and another pull request); the web needs the button that reaches them. The file is an Excel workbook (`.xlsx`); it started as a CSV, see "History of the format".

## History of the format

- **First version (2026-12-09):** the back end was to answer a CSV file and the link read "Exportar CSV".
- **Scope change (2026-12-09):** the author of the idea asked for an Excel workbook (`.xlsx`) in place of the CSV, on the same two routes, with the same parameters and the same visibility rules. The web change is only the text of the link. **This change was requested by the author of the idea and is pending confirmation by the manager (Lucas).** The change id keeps "csv" so the branch, the folder and the change document stay linked; the content now speaks of Excel.

## What Changes

- Add an "Exportar Excel" link to the "Clientes" screen. It points to `GET /api/v1/customers/export` with the search text the person is looking at (`q`), and without `q` when no text is applied.
- Add an "Exportar Excel" link to the "Meus pedidos" screen. It points to `GET /api/v1/orders/mine/export` with the same customer and status filters that screen sends to `GET /api/v1/orders/mine` (`customerId`, `status`), and never the page cursor.
- Each link is a plain anchor with a `download` attribute: no script request, no response handling. The browser sends the session cookie and saves the file.
- Each link follows what is on screen at that moment: it changes when the search or a filter changes, and it is shown only while there is a list to export.
- The link takes the API address from the one the application already uses for every other request.

## Capabilities

### New Capabilities

- `customers`: the Excel export link of the customer search screen. The capability has no spec under `openspec/specs/` yet (the change `s2-02-web-customer-search` that introduces it is not archived), so this change adds a delta that only holds the export requirement.

### Modified Capabilities

- `orders`: the Excel export link of the "Meus pedidos" screen, added to the existing order tracking requirements.

## Impact

- **Business:** a seller or manager can export the orders they see, and any role that sees the customer search can export the list it shows. Which rows the file holds, and whether the role may export, is decided by the back end.
- **Security:** no secret, token or new `VITE_*` variable is added. The link is built from the address already in `VITE_API_URL` and a relative path, so the session cookie is only sent to the API's own address. No authentication header is involved; a link cannot send one. The screen stays the access guard: roles that cannot open the screen never get the link.
- **API contract (consumed, defined by the back end):** `GET /api/v1/customers/export?q=<text>` and `GET /api/v1/orders/mine/export?customerId=<uuid>&status=<status>`, both answering an Excel workbook (`.xlsx`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`) as an attachment. The web does not read the response. Because `download` is ignored by browsers when the API address is not the page's own address, the back end must answer with `Content-Disposition: attachment` so the file is saved in every environment.
- **Merge order:** this web change MUST NOT be merged before the back end pull request that creates both routes; before it, the links would lead to a `404`.
- **Out of scope:** any format other than the Excel workbook (CSV included); screens other than the two above; any handling of a failed download beyond what the browser does; the document triage; the one-character customer search rule (another pull request).
