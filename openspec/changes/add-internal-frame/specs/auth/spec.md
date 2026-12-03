## ADDED Requirements

### Requirement: Internal page frame

Every internal page, including the refusal of a page not allowed for the role, SHALL be shown inside one frame with the DistriLux brand, a navigation named "Menu principal" with the role's menu entries in their order followed by "Sair", the entry of the current page marked as current, and the signed-in user's name and role as "Vendedor", "Gerente", "Financeiro" or "Administrador". A failed sign-out SHALL be reported inside the frame. Above 860 px the frame SHALL stand beside the page content; at 860 px or narrower it SHALL stand above it with every menu entry on screen, without a control to open the menu. At 390 px there MUST be no horizontal page scroll and no automatically detectable WCAG 2.1 A or AA violation.

#### Scenario: Frame of a signed-in user

- **WHEN** a user of any role opens one of their pages
- **THEN** the brand, their menu with the current entry marked, their name and role and "Sair" are shown around the page

#### Scenario: Refused page

- **WHEN** a signed-in user opens a page not allowed for their role
- **THEN** "Você não tem acesso a esta página" is shown inside the frame

#### Scenario: Frame at 390 px

- **WHEN** internal pages are viewed at 390 px width
- **THEN** every menu entry and "Sair" are on screen above the content, with no horizontal page scroll and no accessibility violation

### Requirement: Pages under construction

A page that has no feature yet SHALL show its title as in the user's menu, "Em construção" and "Esta tela ainda não faz parte da entrega atual.".

#### Scenario: Page without a feature

- **WHEN** a user opens a page without a feature, such as "Clientes"
- **THEN** its title, "Em construção" and the explanation are shown

### Requirement: Working features inside the frame

"Usuários", "Contratos e avisos" and "Sincronização com o ERP" SHALL keep their features inside the frame, and every internal page SHALL keep the ERP status strip above its content, except the commercial dashboard (`/painel`), which shows the same status in its own header (`s2-08-overdue-customers`).

#### Scenario: Features in the frame

- **WHEN** a signed-in user opens one of those three pages
- **THEN** the feature is shown, not "Em construção", with the ERP status strip

### Requirement: Light portal

The portal SHALL keep its light appearance on every page and dialog under any color scheme preference.

#### Scenario: Dark preference

- **WHEN** a page is opened with a dark color scheme preference
- **THEN** it has the same light background and dark text as with a light preference
