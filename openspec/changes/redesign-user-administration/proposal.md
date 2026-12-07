## Why

The "Usuários" page (`s1-04-web-user-administration`) listed users in a plain table with browser validation in its dialogs. In the web redesign approved by João on 2026-12-06 it took the portal identity: users with avatar, email and profile icon, a search by name or email, a profile filter, ordering by last access, the signed-in administrator marked, institutional dialogs with their own field validation, a clearer link delivery and focus that returns where it came from. This change specifies those differences.

## What Changes

- **List (BREAKING for columns and copy):** subtitle "Gerencie os usuários e seus acessos ao portal.", section "Usuários cadastrados" with its count, columns "Usuário", "Perfil de acesso", "Vendedor no ERP", "Último acesso", "(você)" on the administrator's own row; the self-registration note moves below the section; at 390 px the table scrolls inside its region.
- **Search, filter and ordering (new, web only):** by name or email ignoring case and accents, by profile, and by last access, most recent first by default (João, 2026-12-06).
- **Registration (BREAKING):** "Cadastrar usuário" without "+", fields "Nome completo", "E-mail", "Perfil de acesso" and, only for sellers, "Vendedor no ERP"; the dialog validates its own fields with messages beside them instead of the browser's validation.
- **Link delivery (BREAKING for copy):** "Usuário cadastrado" or "Novo link gerado", "Copiar link de acesso" that turns into "Link copiado", "Concluir".
- **Dialogs:** institutional look and focus returned to the opener on close.

### In scope

`/usuarios` for `ADMIN`: list, search, filter, ordering, registration, link delivery and renewal dialogs.

### Out of scope

- "Online agora" or any presence indicator: the API only gives `lastLoginAt`; presence needs a backend field and is not decided.
- Editing or deactivating users, the invitation page (`user-invitation`), sending emails.
- Backend and API contract changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `user-administration`: modifies "User list", "User registration", "Invitation link delivery" and "New invitation link" (`s1-04-web-user-administration`); adds the search, filter and ordering, the mark of the signed-in administrator and the focus return. The capability has no consolidated spec yet; see design D4.

## Impact

- **Business:** the administrator finds a user and sees who has been away the longest without leaving the page.
- **Security:** unchanged rules: the token is shown once, never stored; "(você)" uses the identity the session already holds; search and filter run over the list received and send nothing.
- **API contract:** unchanged. "Último acesso" is the last sign-in (`lastLoginAt`); session activity is not exposed.
- **Code:** `src/features/user-administration` (page, dialogs, role icons), `src/app/routes/users-route.tsx` (`currentUserId`), `src/shared/components/modal-dialog.tsx` (icon, footer, focus return), tests and e2e of users.
