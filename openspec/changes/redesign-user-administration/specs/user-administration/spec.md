## ADDED Requirements

### Requirement: Search, profile filter and ordering of users

When the list has users, the section SHALL offer a search field named "Buscar por nome ou e-mail", which keeps the users whose name or email contains the trimmed text ignoring letter case and accents; a control named "Perfil de acesso" with "Todos os perfis", "Vendedor", "Gerente", "Financeiro" and "Administrador"; and a control named "Ordenar por" with "Acesso mais recente primeiro", the initial order, and "Acesso mais antigo primeiro". The order SHALL follow the last sign-in; users who never signed in, invited users included, SHALL come last with the most recent first and first with the oldest first, and users with the same last sign-in SHALL keep the order received. Search and filter SHALL apply together, MUST NOT send a request, and SHALL show "N de M usuários" in the section header; when no user is left the page SHALL announce "Nenhum usuário encontrado.". Rows that stop matching SHALL leave the table and the reading order, without animation when reduced motion is preferred.

#### Scenario: Initial order by last access

- **GIVEN** the server returns Ana (last sign-in yesterday), Bruno (never signed in) and Carla (last sign-in today), in that order
- **WHEN** the administrator opens "Usuários"
- **THEN** "Ordenar por" shows "Acesso mais recente primeiro" and the rows are Carla, Ana, Bruno

#### Scenario: Oldest first

- **WHEN** the administrator chooses "Acesso mais antigo primeiro" for the same users
- **THEN** the rows are Bruno, Ana, Carla

#### Scenario: Search ignoring accents

- **WHEN** the administrator types "joao" and a user is named "João Ferreira"
- **THEN** only that user remains, the header shows "1 de N usuários" and no request is made

#### Scenario: Filter by profile

- **WHEN** the administrator chooses "Gerente" in "Perfil de acesso"
- **THEN** only managers remain, in the chosen order

#### Scenario: Nothing found

- **WHEN** the search and the filter leave no user
- **THEN** "Nenhum usuário encontrado." is announced and the hidden rows cannot be reached by keyboard or screen reader

### Requirement: Signed-in administrator marked in the list

The row of the administrator using the page SHALL show "(você)" after their name, and no other row SHALL.

#### Scenario: Own row

- **WHEN** the administrator "Lucas Moura" opens "Usuários"
- **THEN** their row reads "Lucas Moura (você)" and the other rows have no mark

### Requirement: Focus returns when a dialog closes

Closing a registration, new link or invitation link dialog SHALL return the keyboard focus to the control that opened it, when that control is still on the page.

#### Scenario: Cancel the registration

- **WHEN** the administrator opens "Cadastrar usuário" with the keyboard and chooses "Cancelar"
- **THEN** the dialog closes and the focus is on "Cadastrar usuário"

#### Scenario: Cancel a new link

- **WHEN** the administrator opens "Gerar novo link" on a row and presses Escape
- **THEN** the dialog closes, no request is sent and the focus is on that row's "Gerar novo link"

## MODIFIED Requirements

### Requirement: User list

The "Usuários" page, reachable only by ADMIN as defined by the `auth` capability, SHALL show the subtitle "Gerencie os usuários e seus acessos ao portal.", a section "Usuários cadastrados" with "1 usuário" or "N usuários", and below it the note "Não há autocadastro. Cada vendedor é ligado ao vendedor do ERP, que define a carteira.". The section SHALL hold a table with the columns "Usuário" (the initials as a decorative avatar, the name and the email), "Perfil de acesso", "Vendedor no ERP" and "Último acesso", and an actions column, in the order defined by "Search, profile filter and ordering of users". Roles SHALL read "Vendedor", "Gerente", "Financeiro" and "Administrador", each beside a decorative icon. An empty ERP seller name SHALL read "—". The last access column SHALL show:

- for an active user who has signed in, the date and time as `dd/mm/aaaa hh:mm` in the browser's time zone;
- for an active user who never signed in, "Nunca acessou";
- for an invited user, "Convite pendente até dd/mm/aaaa hh:mm";
- for a user whose invitation expired, "Convite vencido".

While the list loads, the page SHALL show "Carregando usuários…". A failure SHALL show "Não foi possível carregar os usuários.", the reason as defined by the `auth` capability failure messages and a "Tentar novamente" button. An empty list SHALL show "Nenhum usuário cadastrado.".

#### Scenario: Users are listed

- **GIVEN** the server returns an active seller with ERP seller name and a last access, an active manager who never signed in, an invited finance user and an administrator with an expired invitation
- **WHEN** the administrator opens "Usuários"
- **THEN** the four rows show the names with their emails, the role names, "—" for non-sellers, the formatted last access, "Nunca acessou", "Convite pendente até …" with the expiry, and "Convite vencido"

#### Scenario: List failure with retry

- **WHEN** listing users fails and the administrator chooses "Tentar novamente" after the server recovers
- **THEN** the failure message and its reason are shown, and after the retry the table is shown

#### Scenario: Wide viewport keeps the columns aligned

- **GIVEN** the server returns users with and without the "Gerar novo link" action
- **WHEN** the page is shown at 1280 px wide
- **THEN** in every row each of the four values starts at the same horizontal position as its column header

#### Scenario: Dialogs fit a narrow viewport

- **WHEN** the registration dialog, the invitation link dialog or the new link confirmation is open at 390 px wide
- **THEN** the dialog and its content fit without horizontal scrolling and pass the automated accessibility check

#### Scenario: Narrow viewport

- **WHEN** the page is shown at 390 px wide
- **THEN** the page has no horizontal scroll, the table scrolls inside its own region named "Lista de usuários", which can be reached and scrolled by keyboard, and the page passes the automated accessibility check

### Requirement: User registration

The "Cadastrar usuário" button SHALL open the dialog "Cadastrar usuário" with the fields "Nome completo", "E-mail" and "Perfil de acesso" ("Selecione o perfil"), and, only while the profile is "Vendedor", the field "Vendedor no ERP" with "O vínculo define a carteira de clientes que a pessoa poderá acessar."; the note "Depois do cadastro, o sistema gera um link para criar a senha. Você o copia e entrega à pessoa: nenhum e-mail é enviado."; and the buttons "Cancelar" and "Cadastrar usuário". Name, email and profile SHALL be required and checked by the dialog itself, not by the browser: "Informe o nome completo.", "Informe o e-mail.", "Informe um e-mail válido.", "Escolha o perfil de acesso." and "Escolha o vendedor no ERP." SHALL be shown next to their fields, which SHALL be marked invalid and described by their messages, with the focus moved to the first invalid field and nothing sent; a message SHALL disappear when its field is changed. The ERP seller field SHALL offer only the available ERP seller names returned by the server; when none is available it SHALL read "Nenhum vendedor do ERP disponível. Aguarde a próxima sincronização." and "Cadastrar usuário" SHALL be marked unavailable for a seller. While registering, the button SHALL be disabled and read "Cadastrando…". A conflict SHALL be shown next to the field: "Este e-mail já está cadastrado." or "Este vendedor do ERP já está ligado a outro usuário.". Other failures SHALL show the reason as defined by the `auth` capability failure messages, keeping the typed data. On success the dialog SHALL show the invitation link and the list SHALL include the new user.

#### Scenario: Manager is registered

- **WHEN** the administrator fills name, email and profile "Gerente" and chooses "Cadastrar usuário"
- **THEN** the server receives that data without an ERP seller name, the invitation link is shown, and the list then includes the user as "Convite pendente até …"

#### Scenario: Seller requires an available ERP seller name

- **GIVEN** the server returns the available ERP seller names "Ana Souza" and "Bruno Lima"
- **WHEN** the administrator chooses profile "Vendedor"
- **THEN** the ERP seller field appears, offers exactly those two names, and registration is not submitted until one is chosen, showing "Escolha o vendedor no ERP."

#### Scenario: ERP seller field only for sellers

- **WHEN** the administrator chooses a profile other than "Vendedor" after choosing an ERP seller name
- **THEN** the field is no longer shown and no ERP seller name is sent

#### Scenario: No ERP seller name available

- **GIVEN** the server returns no available ERP seller name
- **WHEN** the administrator chooses profile "Vendedor"
- **THEN** the field reads "Nenhum vendedor do ERP disponível. Aguarde a próxima sincronização." and "Cadastrar usuário" is unavailable

#### Scenario: Email already registered

- **WHEN** the server answers registration with a conflict on the email
- **THEN** "Este e-mail já está cadastrado." is shown next to the email field and the typed data is kept

#### Scenario: ERP seller name already linked

- **WHEN** the server answers registration with a conflict on the ERP seller name
- **THEN** "Este vendedor do ERP já está ligado a outro usuário." is shown next to that field

#### Scenario: Registration pending and other failures

- **WHEN** registration is pending and then fails with no connection
- **THEN** the button reads "Cadastrando…" and is disabled while pending, and afterwards the no-connection reason is shown with the typed data kept

#### Scenario: Empty and malformed fields

- **WHEN** the administrator submits with an empty name and the email "maria@"
- **THEN** "Informe o nome completo." and "Informe um e-mail válido." are shown next to their fields, the focus is on the name field and no request is sent

### Requirement: Invitation link delivery

After a registration or a new invitation, the system SHALL show a dialog titled "Usuário cadastrado" or "Novo link gerado", announcing "Cadastro de <nome> concluído." or "Novo link gerado para <nome>. O link anterior deixou de funcionar.", with "Entregue este link a <nome> para criar a senha. Nenhum e-mail foi enviado.", the link built from the portal's own address as `<origin>/criar-senha#<token>` in a read-only field labelled "Link de convite" that selects its text on focus, "Vale até dd/mm/aaaa hh:mm e só pode ser usado uma vez. Por segurança, ele não será mostrado de novo.", and the buttons "Concluir" and "Copiar link de acesso". Copying SHALL confirm by turning the button into "Link copiado" for a moment; if the browser refuses, it SHALL show "Não foi possível copiar. Selecione o link e copie manualmente.". Once closed, the link SHALL NOT be shown again and SHALL NOT be kept in the browser.

#### Scenario: Link is copied

- **WHEN** the administrator chooses "Copiar link de acesso"
- **THEN** the clipboard receives exactly `<origin>/criar-senha#<token>` and the button reads "Link copiado", then returns to "Copiar link de acesso"

#### Scenario: Clipboard refused

- **WHEN** the browser refuses the clipboard write
- **THEN** "Não foi possível copiar. Selecione o link e copie manualmente." is shown and the link stays selectable

#### Scenario: Link is not shown again

- **WHEN** the administrator closes the link dialog with "Concluir" and reloads the page
- **THEN** the link is not visible anywhere and browser storage does not contain the token

### Requirement: New invitation link

The system SHALL offer "Gerar novo link" on each row with "Convite pendente" or "Convite vencido" and on no other row. Choosing it SHALL open the dialog "Gerar novo link" asking "Gerar um novo link para <nome>? O link anterior deixa de funcionar." with "Cancelar" and "Gerar novo link", which reads "Gerando…" while pending. On confirmation it SHALL request a new invitation and show the link as in "Invitation link delivery", and the row SHALL then read "Convite pendente até …" with the new expiry. A failure SHALL show the reason as defined by the `auth` capability failure messages.

#### Scenario: Expired invitation is renewed

- **WHEN** the administrator confirms "Gerar novo link" on a row with "Convite vencido"
- **THEN** "Novo link gerado" shows the new link and the row reads "Convite pendente até …" with the new expiry

#### Scenario: Cancelled renewal

- **WHEN** the administrator chooses "Gerar novo link" and then "Cancelar"
- **THEN** no request is sent

#### Scenario: Active users have no renewal

- **WHEN** the list shows active users
- **THEN** their rows have no "Gerar novo link" action
