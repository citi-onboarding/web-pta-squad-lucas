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

Outside the demo mode, "Usuários", "Contratos e avisos" and "Sincronização com o ERP" SHALL keep their features inside the frame, and every internal page SHALL keep the ERP status strip above its content.

#### Scenario: Features in the real portal

- **WHEN** a user signed in against the API opens one of those three pages
- **THEN** the feature is shown, not "Em construção", with the ERP status strip

### Requirement: Light portal

The portal SHALL keep its light appearance on every page and dialog under any color scheme preference.

#### Scenario: Dark preference

- **WHEN** a page is opened with a dark color scheme preference
- **THEN** it has the same light background and dark text as with a light preference

### Requirement: Demo mode of a demonstration build

Only a build made with the public setting `VITE_DEMO_MODE` equal to `true` SHALL offer the demo mode. Its sign-in screen SHALL show, below the form, a switch "Modo demonstração", off at first. Turned on, it SHALL show a note that the people are fictitious and no password is used, and the choices "Patrícia Lins" (Vendedora), "Fernanda Cavalcanti" (Gerente), "Sérgio Barros" (Financeiro) and "Lucas Moura" (Administrador). Choosing a person SHALL sign in without a password, with the same pending state, connection sequence and role destination as an accepted sign-in, and MUST NOT allow a second choice while pending. The session SHALL be simulated, survive a reload of the tab and end with "Sair", and identity and role access rules SHALL apply to it. Every internal page SHALL show the notice "Demonstração · pessoas fictícias, sem dados reais" with the person's name and title in the frame, MUST NOT show the ERP status strip, and every page, including "Usuários", "Contratos e avisos" and "Sincronização com o ERP", SHALL be under construction. The demo build MUST NOT send any request to the API.

#### Scenario: Switch reveals the people

- **WHEN** an anonymous visitor of the demo build turns "Modo demonstração" on
- **THEN** the note and the four people with their titles are shown, and they are hidden while it is off

#### Scenario: Sign in as a person

- **WHEN** one of the four people is chosen
- **THEN** their role destination is shown with the demonstration notice and their name and title, and no request reaches the API

#### Scenario: Demo pages

- **WHEN** a demo person opens "Usuários", "Contratos e avisos" or "Sincronização com o ERP"
- **THEN** it is under construction, with no ERP status strip

#### Scenario: Simulated session

- **WHEN** a demo person reloads the page, and later chooses "Sair"
- **THEN** they stay signed in after the reload, and "Sair" returns to the sign-in screen where internal pages are refused again

### Requirement: Demo kept out of the normal build

A build made without `VITE_DEMO_MODE` equal to `true` MUST NOT contain the demo switch, the demo people, the simulated session or any demo data, in any file, and SHALL use the API for sign-in. An automated check of the built files SHALL fail when any of them is present, and when there are no built files to check.

#### Scenario: Normal build

- **WHEN** the portal is built without the setting
- **THEN** no built file contains demo content and the sign-in screen offers no demo

#### Scenario: Demo content in a build

- **WHEN** the check runs on built files that contain demo content, or on a directory without built files
- **THEN** it fails and names the reason
