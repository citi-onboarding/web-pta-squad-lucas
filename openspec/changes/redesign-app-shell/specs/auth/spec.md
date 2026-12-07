## ADDED Requirements

### Requirement: Workspace surface

Above 860 px the page content SHALL be on a surface with rounded corners, set into a navy background with a margin above, below and to its right. The surface SHALL fill the remaining area and long content MUST scroll inside it, leaving the frame in place.

#### Scenario: Wide screen

- **WHEN** an internal page is viewed above 860 px
- **THEN** the rounded surface fills the area beside the menu with the margins around it

#### Scenario: Long content

- **WHEN** the content is taller than the screen
- **THEN** it scrolls inside the surface and the window does not scroll

### Requirement: Collapsible side menu

Above 860 px the side menu SHALL be 232 px wide when expanded and 64 px wide when collapsed, switched by a button at its top named "Recolher menu" or "Expandir menu", outside "Menu principal", with no transition when reduced motion is preferred. It SHALL start expanded and MUST keep the user's choice across pages and reloads on the same browser. Collapsed, it SHALL show the brand symbol, the entry icons, the appearance switch, the user's initials and the sign-out icon, and every entry, the appearance switch and "Sair" MUST keep their accessible names.

#### Scenario: Collapse and expand

- **WHEN** the user presses "Recolher menu" and then "Expandir menu"
- **THEN** the menu becomes 64 px wide and then 232 px wide again

#### Scenario: Choice remembered

- **WHEN** the user collapses the menu and opens another page or reloads
- **THEN** the menu is still collapsed

#### Scenario: Storage unavailable

- **WHEN** the browser refuses to store the choice
- **THEN** the menu starts expanded and can still be switched on the page

#### Scenario: Sign-out failure while collapsed

- **WHEN** signing out fails with the menu collapsed
- **THEN** the failure message is fully readable

### Requirement: Collapsed menu tooltips

With the menu collapsed, pointing at or keyboard-focusing an entry, the appearance switch or "Sair" SHALL show its label beside it, fully visible; the appearance switch SHALL read "Aparência: modo claro" or "Aparência: modo escuro". Escape SHALL dismiss it. No tooltip SHALL be shown for entries when expanded.

#### Scenario: Pointer and keyboard

- **WHEN** an entry of the collapsed menu is pointed at or focused
- **THEN** its label is shown beside it

#### Scenario: Appearance switch collapsed

- **WHEN** the appearance switch of the collapsed menu is focused in the light appearance
- **THEN** "Aparência: modo claro" is shown beside it

#### Scenario: Dismissed

- **WHEN** Escape is pressed while a tooltip is shown
- **THEN** the tooltip is hidden

### Requirement: Current entry highlight

The current entry SHALL have a fill lighter than the menu, an amber icon and white text, with no amber bar or outline.

#### Scenario: Current page

- **WHEN** a page of the menu is open
- **THEN** only its entry has that highlight

### Requirement: Narrow screens keep the stacked menu

At 860 px or narrower the menu SHALL stay above the content with every entry and its label on screen and no collapse button, even if the user had collapsed it, and the page SHALL scroll as a whole.

#### Scenario: Collapsed choice on a narrow screen

- **WHEN** a user who collapsed the menu opens a page at 390 px
- **THEN** the full stacked menu is shown, with no collapse button, horizontal scroll or accessibility violation

### Requirement: Frame header holds only the ERP status

Every internal page, the commercial dashboard included, SHALL show at the top of the workspace a header whose only content is the ERP sync status defined by the `erp-sync` capability. The header MUST NOT show a breadcrumb, the page name or a separator, and no page SHALL show a second status strip of its own.

#### Scenario: Status in the header

- **WHEN** a signed-in user opens any internal page, including `/painel`
- **THEN** the ERP status is shown once, in the header above the page content, and no breadcrumb or page name is shown there

#### Scenario: Refused page

- **WHEN** a signed-in user opens a page not allowed for their role
- **THEN** the header still shows the ERP status above "Você não tem acesso a esta página"

### Requirement: Dark appearance switch

"Menu principal" SHALL offer, after the menu entries and before the user's name, a switch named "Modo escuro" that is on in the dark appearance and off in the light one, with the visible label "Aparência" and the current mode "Modo claro" or "Modo escuro". Turning it on SHALL show the frame, its pages and their dialogs in the dark appearance at once, without a reload; turning it off SHALL return them to the light appearance. The choice MUST be kept across pages and reloads on the same browser, and a reload MUST show the chosen appearance from the first paint, never the other one first. When the browser refuses to store the choice, the switch SHALL still work on the open page and the next reload SHALL start light. The sign-in screen, the password creation screen and the session check failure screen MUST stay light whatever the choice.

#### Scenario: Turn on the dark appearance

- **WHEN** a signed-in user turns on "Modo escuro"
- **THEN** the switch is checked, its label reads "Modo escuro", and the workspace and page content use the dark appearance

#### Scenario: Choice kept after a reload

- **WHEN** the user turned on "Modo escuro" and reloads or opens another page
- **THEN** the page is dark from the first paint and the switch is checked

#### Scenario: Storage refused

- **WHEN** the browser refuses to store the choice and the user turns on "Modo escuro"
- **THEN** the open page turns dark and a reload starts light

#### Scenario: Screens outside the frame stay light

- **WHEN** a user who chose the dark appearance signs out, opens the password creation screen or meets the session check failure screen
- **THEN** that screen is shown in the light appearance

### Requirement: Readable dark appearance

In the dark appearance every internal page, including "Meus pedidos", its dialogs and its states, SHALL keep its text and controls readable, and MUST have no automatically detectable WCAG 2.1 A or AA violation, colour contrast included, at a wide width and at 390 px, with no horizontal page scroll at 390 px. Meaning conveyed by colour in the light appearance SHALL still be conveyed in words in the dark one.

#### Scenario: Internal pages in dark

- **WHEN** each internal page of every role is opened in the dark appearance at 1280 px and at 390 px
- **THEN** the accessibility scan reports no violation and there is no horizontal page scroll at 390 px

#### Scenario: Meus pedidos in dark

- **WHEN** a seller opens "Meus pedidos" and an order detail in the dark appearance
- **THEN** the list, filters, status labels and history are readable and the accessibility scan reports no violation

### Requirement: Shared pointer highlight

Inside the frame, every element that acts when clicked and reacts to the pointer, such as a row that opens a record, a shortcut cell or a secondary button, SHALL use one pointer highlight shared by the whole portal in each appearance, a very light yellow in the light appearance and its dark counterpart in the dark one, with the text still readable. Elements that do not act when clicked, such as plain indicators, MUST NOT change their appearance when pointed at. The highlight MUST NOT be the only sign of an element's state or meaning.

#### Scenario: Same highlight across pages

- **WHEN** the pointer rests on a customer result row and then on a contract shortcut of the dashboard, in the same appearance
- **THEN** both show the same highlight colour

#### Scenario: Dark appearance

- **WHEN** the user chose "Modo escuro" and points at a clickable row
- **THEN** the row shows the dark counterpart of the highlight and its text passes the contrast check

#### Scenario: Plain indicator

- **WHEN** the pointer rests on an indicator that does not act when clicked
- **THEN** its background and text do not change

### Requirement: Page transition between internal pages

A move between two pages of the frame started by a menu entry, a link or a button SHALL keep the previous page on screen and cross-fade to the next one once its frame is ready, instead of showing an empty screen while the next page checks the identity. The previous picture MUST NOT be held for more than 1.5 s. The transition MUST NOT apply to a move to or from `/`, `/entrar` or `/criar-senha`, to a change of the address that keeps the same page (such as the search text in `?q=`), to a move that replaces the history entry, or to a step through the browser history, which keep their current behaviour; a browser without view transitions SHALL move at once. With reduced motion the move SHALL happen without animation. The transition MUST NOT change what each page shows before its identity check answers.

#### Scenario: Menu entry

- **WHEN** a signed-in user chooses another entry of the menu
- **THEN** one transition starts, the previous page stays until the next frame is ready, and the next page is shown

#### Scenario: Same page with another search text

- **WHEN** the user types in a search that keeps its text in the address
- **THEN** no transition starts and every typed character stays in the field

#### Scenario: Leaving the frame

- **WHEN** the user signs out or a page sends the visitor to `/entrar`
- **THEN** no page transition starts and the sign-in screen behaves as before

#### Scenario: Next page never ready

- **WHEN** the next page has not mounted its frame 1.5 s after the move started
- **THEN** the previous picture is released

#### Scenario: Browser without view transitions

- **WHEN** the browser does not support view transitions
- **THEN** the next page opens at once, as before

### Requirement: Energized entrance after sign-in

The first frame shown after a successful sign-in SHALL be energized once: a thin line runs around the workspace and the menu, the header and the page appear in a short sequence, and after 1000 ms no trace of it SHALL remain. A reload, a restored session, a move between pages and a sign-in that did not reach the frame within 10 s MUST NOT energize the frame. With reduced motion nothing SHALL be energized. At 860 px or narrower the line SHALL NOT be drawn. The entrance MUST NOT delay, block or hide any content or control after it ends, and MUST NOT be announced by assistive technology.

#### Scenario: First frame after sign-in

- **WHEN** a user signs in and the destination frame appears
- **THEN** the frame is energized and, 1000 ms later, the energized state and its line are gone

#### Scenario: Reload or next page

- **WHEN** the user reloads the destination or opens another page afterwards
- **THEN** the frame is not energized

#### Scenario: Reduced motion

- **WHEN** a user who prefers reduced motion signs in
- **THEN** the frame is not energized

#### Scenario: Stale sign-in

- **WHEN** a sign-in succeeded but no frame appeared within 10 s, and a frame appears later
- **THEN** that frame is not energized

### Requirement: Section tabs

A row of section tabs inside the frame SHALL be a tab list named by the page in which only the selected tab is in the tab order. A single indicator SHALL mark the selected tab and move to the newly selected one, without animation when reduced motion is preferred. ArrowLeft and ArrowRight SHALL select and focus the previous or next available tab, wrapping at the ends, and Home and End the first and last available tab. A tab marked unavailable SHALL be shown but MUST NOT be selectable by pointer or keyboard. Each available tab SHALL control its panel.

#### Scenario: Keyboard

- **WHEN** the selected tab has focus and the user presses ArrowRight on the last available tab
- **THEN** the first available tab is selected and focused, and its panel is shown

#### Scenario: Unavailable tab

- **WHEN** a tab is marked unavailable and the user presses End or clicks it
- **THEN** it is not selected and the last available tab is selected by End

## MODIFIED Requirements

### Requirement: Internal page frame

Every internal page, including the refusal of a page not allowed for the role, SHALL be shown inside one frame with the DistriLux brand, a navigation named "Menu principal" with the role's menu entries in their order, followed by the appearance switch, the signed-in user's name and role as "Vendedor", "Gerente", "Financeiro" or "Administrador", and "Sair"; the entry of the current page SHALL be marked as current. A failed sign-out SHALL be reported inside the frame. Above 860 px the frame SHALL stand beside the page content; at 860 px or narrower it SHALL stand above it with every menu entry on screen, without a control to open the menu. At 390 px there MUST be no horizontal page scroll and no automatically detectable WCAG 2.1 A or AA violation.

#### Scenario: Frame of a signed-in user

- **WHEN** a user of any role opens one of their pages
- **THEN** the brand, their menu with the current entry marked, the appearance switch, their name and role and "Sair" are shown around the page, in that order

#### Scenario: Refused page

- **WHEN** a signed-in user opens a page not allowed for their role
- **THEN** "Você não tem acesso a esta página" is shown inside the frame

#### Scenario: Frame at 390 px

- **WHEN** internal pages are viewed at 390 px width
- **THEN** every menu entry, the appearance switch and "Sair" are on screen above the content, with no horizontal page scroll and no accessibility violation

### Requirement: Working features inside the frame

"Usuários", "Contratos e avisos", "Sincronização com o ERP", "Painel do comercial", "Clientes" with the customer card, "Triagem de documentos", the order pages and the order builder SHALL keep their features inside the frame, and every internal page, the commercial dashboard (`/painel`) included, SHALL show the ERP status in the frame header and no separate status strip.

#### Scenario: Features in the frame

- **WHEN** a signed-in user opens one of those pages
- **THEN** the feature is shown, not "Em construção", with the ERP status in the frame header

### Requirement: Light portal

The portal SHALL start in its light appearance on every page and dialog under any color scheme preference of the system or browser. Only the user's choice of "Modo escuro" in the frame SHALL turn the frame and its pages dark, and the screens outside the frame SHALL stay light.

#### Scenario: Dark preference

- **WHEN** a page is opened with a dark color scheme preference and the user never chose "Modo escuro"
- **THEN** it has the same light background and dark text as with a light preference

#### Scenario: Dark appearance chosen

- **WHEN** the user chose "Modo escuro" and opens the sign-in screen after signing out
- **THEN** the sign-in screen is light and the internal pages are dark after the next sign-in

### Requirement: Failure messages

The system SHALL describe a failure other than rejected credentials as an alert chosen by the kind of failure, and MUST NOT display text sent by the server. The reasons are:

- request refused as invalid (`400`): "Não foi possível validar os dados. Confira o e-mail e a senha e tente novamente."
- too many requests (`429`): "Muitas tentativas em pouco tempo. Aguarde um minuto e tente novamente."
- no connection or no answer in time: "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente."
- any other server error or an answer that violates the contract: "O servidor não conseguiu responder corretamente. Tente novamente em instantes."

A sign-in failure SHALL show the reason. When identity cannot be determined on the root or an internal page, the system SHALL show, outside the frame and in the light appearance, a whole-page screen with the DistriLux brand, the title "Não foi possível conectar", the fixed text "Não conseguimos verificar sua sessão. Tente novamente em alguns instantes." and a button "Tentar novamente" that checks again. That screen MUST NOT show the reason of the failure, whatever its kind, and MUST NOT end the session. While the new check is pending the screen SHALL stay as it is, with the button unavailable, marked busy, showing a turning indicator and announcing "Verificando…"; when the new check fails again the same screen SHALL stay with the button available. On the sign-in screen, an identity failure SHALL leave only the form. A failed sign-out SHALL show "Não foi possível sair. Você continua conectado." and the reason.

#### Scenario: Sign-in failure

- **WHEN** a sign-in fails for a reason other than rejected credentials
- **THEN** the matching reason is shown and the visitor stays on the sign-in screen

#### Scenario: Identity check failure with retry

- **WHEN** the identity check fails on the root or an internal page with a `429`, a `500`, no connection or an answer that violates the contract, and the user chooses "Tentar novamente" after the server recovers
- **THEN** "Não foi possível conectar" and the fixed text are shown without internal content and without any reason, and after the retry the user reaches the allowed page

#### Scenario: Retry pending and failing again

- **WHEN** the user chooses "Tentar novamente" and the new check is pending and then fails again
- **THEN** the screen stays on screen during the check with the button unavailable and "Verificando…" announced, and afterwards the same screen is shown with the button available

#### Scenario: Identity check failure on the sign-in screen

- **WHEN** the identity check fails on the sign-in screen
- **THEN** the form is shown without a failure message

#### Scenario: Browser reports being offline

- **WHEN** the browser is offline and the user signs in, enters an internal page or signs out
- **THEN** the request is attempted and, without waiting for the connection to return, signing in and signing out show the no-connection reason and the internal page shows the session check failure screen

#### Scenario: Sign-out failure message

- **WHEN** sign-out fails for a reason other than unauthorized
- **THEN** the sign-out failure and its reason are shown and the user remains signed in
