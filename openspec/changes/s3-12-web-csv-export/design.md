## Context

See `proposal.md` for the motivation and scope, and `specs/customers/spec.md` and `specs/orders/spec.md` for the behavior.

Current state that shapes the approach:

- **API address.** `createApiClient` (`src/shared/lib/api/create-client.ts`) resolves every request path against a base URL with a private `createUrl`, which refuses absolute and protocol-relative paths and leaves out `null` and `undefined` parameters. `createBrowserApiClient` takes the base from `env.VITE_API_URL`. The `ApiClient` type only exposes `request`, and several tests build their own `ApiClient` doubles, so it must not grow a method.
- **Customers.** `CustomerSearchPage` requests the list with the applied text `text`, which is the last requested text while a too-short text is typed. Its endpoint is `searchCustomers` (`api/v1/customers`, parameter `q`).
- **Orders.** `MyOrdersPage` reads the filters from the address with `readFilters`, which drops invalid values, and `getTrackedOrders` sends `customerId`, `status` and `cursor` to `api/v1/orders/mine`.
- **Access.** The pages are the guard: `ADMIN` gets "Você não tem acesso a esta página" at `/clientes`, and `FINANCE` keeps its provisional page at `/pedidos`. Anything rendered inside the two pages is therefore already limited to the roles that see them.
- **Back end.** Another repository and pull request creates `GET /api/v1/customers/export` and `GET /api/v1/orders/mine/export`. This design assumes `q` for customers and `customerId` and `status` for orders, the names the two list routes already use.

## Goals / Non-Goals

**Goals:**

- One way to build an API address outside the client, sharing its rules (relative paths only, no empty parameter).
- No copy of the list parameters: the export address uses the same function that builds the parameters of the list request.
- A link that cannot be stale: it is computed from the values the screen is already rendering.

**Non-Goals:**

- Reading, validating or retrying the download response.
- A new method on `ApiClient`, or a new `VITE_*` variable.
- Any role rule of its own: the back end decides who may export, the page decides who sees the button.

## Decisions

### D1: A shared address builder next to the client

- **Choice:** export `createApiUrl(baseUrl, path, params)` from `create-client.ts`, built on the existing `createUrl` and the same base normalization, and `browserApiUrl(path, params)` from `client.ts`, which uses `env.VITE_API_URL`. `createApiClient` keeps its behavior and reuses the same normalization.
- **Rationale:** the export address needs exactly the rules the client applies to a path and to its parameters; sharing the code keeps the "relative paths only" guarantee in one place (AGENTS.md security boundary), and `browserApiUrl` mirrors how `createBrowserApiClient` picks the base.
- **Alternatives rejected:** a `buildUrl` method on `ApiClient` (breaks the typed doubles in existing tests and widens the transport for something that is not a request); concatenating `env.VITE_API_URL` and a string in each feature (duplicates the path guard and the encoding, and would drift from the client); a hard-coded address (forbidden by the task).

### D2: One address function per feature, over the list's own parameters

- **Customers:** `api/search-customers.ts` exports the path constant and `customersExportUrl(text)`, which sends `q` only when the text is not empty. The list request keeps sending `q` as it does today.
- **Orders:** `api/tracked-order-endpoints.ts` extracts the parameters of the list request into one function used by `getTrackedOrders` and exports `trackedOrdersExportUrl(filters)`, which calls it without a cursor. The parameter names live in one place, so the export cannot drift from the list.
- **Rationale:** the specs require the same filter values as the list; the shared function makes that true by construction, and the tests prove it against the list request.
- **Alternatives rejected:** reading the parameters back from the screen address (the screen address holds raw, possibly invalid values; `readFilters` already cleans them, and the page already holds the cleaned `filters`).

### D3: One shared link component

- **Choice:** `src/shared/components/export-link.tsx` renders an anchor with `href`, `download` and the text "Exportar Excel", drawn for the navy header of a block of data: transparent, white text and a faded white border, with the white focus ring of the other controls on navy. Each page places it in the header of its list (`SectionHeader`, through its `action` slot), after the count, only when it shows rows. On a narrow screen the header wraps and the link goes under the count.
- **Rationale:** two features need the same control and a feature must not import another, so the control is promoted to `src/shared` (AGENTS.md). The header already tells what the list holds, so the link sits next to that count and the search field and filters keep their width and place.
- **Alternatives rejected:** a right-aligned row of its own above the table (the first version; the project owner found the lone button in an empty band disconnected and chose the header); a `<button>` that fetches a blob (a request, memory use and error handling the task excludes, and the cookie already travels with a link); a link inside the table footer (far from the top of a list of up to 100 customers); duplicating the component in each feature.
- **Trade-off:** `SectionHeader` is used by many screens, so its wrapping and grouping apply only when an `action` is given; the other headers render as before. In "Meus pedidos" the count is hidden while more pages exist, and the link then sits alone on the right of the header. The header comes before the search field and the filters, so the link now precedes them in the keyboard order.

### D4: What the link follows, and when it is shown

- **Customers:** the link uses the applied text of the list on screen, not the text in the field, so a too-short text keeps the link of the results still shown, and it is rendered only when the list has at least one customer.
- **Orders:** the link uses the filters the page already derived from the address, and is rendered only in the branch that shows at least one order, so it is absent while loading, after a first page failure, after a session refusal and on the empty states.
- **Choice of hiding over disabling:** a link has no `disabled` state; an `aria-disabled` link still navigates unless the click is cancelled. Hiding is consistent with the screens, which show a state message instead of a control that does nothing, and means a visible link is always a link to what is on screen.
- **Rejected:** keeping the link visible while loading (it would point to a list that is not the one on screen yet); a disabled-looking link (needs script to cancel navigation).

### D6: The format is a back end matter; the component has a neutral name

- **Choice:** the link changed from CSV to Excel (`.xlsx`) by changing its text only (scope change requested by the author of the idea, pending the manager's confirmation). The addresses, the parameters, the visibility rules and the `download` attribute stay as they were. The shared component is `ExportLink` in `export-link.tsx`, with no format in its name, so a later change of format touches the text only.
- **Rationale:** the browser saves whatever the route answers, so the format lives in the back end. A single constant text avoids a format option nobody asked for.
- **Alternatives rejected:** a `format` prop on the component (no second format exists); keeping `ExportCsvLink` (a name that says CSV on an Excel link misleads the next reader); a different path such as `/export.xlsx` (the back end kept the routes).
- **Risk:** the back end must answer with `Content-Disposition: attachment` and a `.xlsx` file name, or a cross-origin browser may try to display the workbook instead of saving it.

### D5: No ADR

The change adds one small shared component and one address helper, is local and reversible, and follows the rules already in `AGENTS.md`. `docs/adr/README.md` criteria are not met; the change document records "Not applicable".

## Risks / Trade-offs

- **`download` ignored across origins** → when the API address differs from the page's (the default `VITE_API_URL` is `http://localhost:3001` while the app is on port `5173`), browsers ignore `download` and navigate. The back end MUST answer with `Content-Disposition: attachment` (recorded in the proposal) so the file is saved in either case. The cookie reaches the API on that navigation only if its `SameSite` setting allows a top-level `GET`; this cannot be verified in this repository.
- **The route does not exist yet** → merge order: the back end pull request first, recorded in the proposal and the change document.
- **No failure feedback** → a refused or failed download shows what the browser shows. Accepted by the task (out of scope).
- **The link appears when results arrive** → it fits the header height on a wide screen, so nothing moves; on a narrow screen the header grows when the count and the link arrive.

## Migration Plan

No data or configuration change. Rollback is reverting the web pull request; the back end routes can stay.
