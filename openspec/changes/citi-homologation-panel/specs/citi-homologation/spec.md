## ADDED Requirements

### Requirement: The homologation panel loads only for tabs opened by its link

The portal SHALL load the CITi homologation script from `https://painel-citi-production.up.railway.app/homologa/v1.js` only when the page address carries `#citi=` followed by a token of 20 to 128 letters, digits, `_` or `-`, or when the tab's session storage holds the key `citi-hom:token`. In any other case the portal SHALL make no request to that origin. A session storage that cannot be read SHALL count as holding no token. The script SHALL be loaded once, without delaying the portal.

#### Scenario: A normal visit does not load the panel

- **WHEN** a person opens the portal without `#citi=` in the address and with no stored token
- **THEN** no request is made to `painel-citi-production.up.railway.app`

#### Scenario: The panel link loads the panel

- **WHEN** the portal is opened with `#citi=` and a token of 24 valid characters in the address
- **THEN** the homologation script is requested once and runs

#### Scenario: A stored token loads the panel after a reload

- **GIVEN** the tab's session storage holds `citi-hom:token`
- **WHEN** the portal is opened without `#citi=` in the address
- **THEN** the homologation script is requested once and runs

#### Scenario: An invalid token does not load the panel

- **WHEN** the portal is opened with `#citi=abc` in the address
- **THEN** no request is made to `painel-citi-production.up.railway.app`

### Requirement: A panel that fails to load never affects the portal

When the homologation script cannot be loaded, the portal SHALL keep working as without the panel.

#### Scenario: The panel script answers an error

- **WHEN** the portal is opened through the panel link and the script request answers `404`
- **THEN** the sign-in page is shown as usual
