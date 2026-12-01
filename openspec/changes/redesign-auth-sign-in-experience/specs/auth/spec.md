## MODIFIED Requirements

### Requirement: Sign-in screen

The system SHALL offer a sign-in screen with the brand "DistriLux", the heading "Bem-vindo(a) de volta", the text "Acesse sua conta na DistriLux.", a field labelled "E-mail corporativo" with the placeholder "nome@distrilux.com.br", a masked field labelled "Senha" with the placeholder "Sua senha" and a button "Entrar", with no footer line below the form. The brand SHALL be the DistriLux wordmark, shown as one graphic named "DistriLux": its symbol is the letter D, followed by "ISTRI" in white and "LUX" in amber. It MUST NOT typeset the D again next to the symbol, and MUST NOT depend on a font to be drawn. A toggle named "Mostrar senha" SHALL reveal the password, then be named "Ocultar senha" and report its pressed state; choosing it again SHALL mask the password. While the password field has focus and Caps Lock is on, the screen SHALL show "Caps Lock ativado". The screen SHALL keep its light appearance under any color scheme preference. It MUST NOT offer self-registration, password recovery or a shortcut that fills in a test credential.

#### Scenario: Screen content

- **WHEN** an anonymous visitor opens the sign-in screen
- **THEN** the brand, heading, text, both labelled fields with their placeholders and the button are shown, with no footer and no registration, password recovery or test access option

#### Scenario: Brand wordmark

- **WHEN** the sign-in screen is opened
- **THEN** the brand is exposed as one graphic named "DistriLux", with no typeset text of its own beside the symbol

#### Scenario: Show and hide the password

- **WHEN** the visitor chooses "Mostrar senha" and then "Ocultar senha"
- **THEN** the password is shown as plain text with the toggle pressed, and then masked again with the toggle not pressed

#### Scenario: Caps Lock hint

- **WHEN** the visitor types in the password field with Caps Lock on
- **THEN** "Caps Lock ativado" is shown, and it disappears when Caps Lock is turned off or the field loses focus

#### Scenario: Dark color scheme preference

- **WHEN** the sign-in screen is opened with a dark color scheme preference
- **THEN** it is shown with the same light form panel

### Requirement: Sign-in with email and password

The system SHALL submit the email and password as entered, identifying itself as the web client, except that the email field removes leading and trailing whitespace. A wrong password and an unknown email MUST both show "E-mail ou senha incorretos. Confira os dados e tente novamente.", clear the password field, mark it as invalid, move focus to it and keep the email. A response that does not match the agreed contract MUST NOT sign the user in.

#### Scenario: Successful sign-in

- **WHEN** a visitor submits accepted credentials
- **THEN** the user is signed in and taken to the destination of their role

#### Scenario: Late anonymous identity answer

- **WHEN** an identity check started before sign-in is answered as unauthorized after the sign-in succeeded
- **THEN** the user remains signed in at their role destination

#### Scenario: Rejected credentials

- **WHEN** the server rejects the credentials as unauthorized
- **THEN** "E-mail ou senha incorretos. Confira os dados e tente novamente." is shown, the password field is empty, marked invalid and focused, the email is kept and the visitor stays on the sign-in screen

#### Scenario: Invalid success response

- **WHEN** sign-in succeeds with a body that violates the contract, such as an unknown role
- **THEN** no internal page or identity is shown

### Requirement: Sign-in fields and pending submission

The system SHALL validate the fields itself, without browser validation, in this order, and show only the first failure:

- empty email (after removing surrounding whitespace): "Informe seu e-mail corporativo.";
- email not shaped as `name@domain.tld`, without spaces: "Digite um e-mail válido, como nome@distrilux.com.br.";
- empty password: "Informe sua senha.".

An invalid submission MUST NOT send a request. It SHALL mark only the failing field as invalid, link the message to that field, show the message as an alert and move focus to that field. Editing a field SHALL remove its invalid mark and hide the current message. A hidden message MUST NOT remain readable by assistive technology. While a sign-in is pending, the button SHALL be disabled and read "Entrando…", an earlier failure message MUST NOT be shown, and further submissions by button or Enter MUST NOT send another request.

#### Scenario: Invalid fields are not submitted

- **WHEN** a visitor submits with an empty field or a malformed email
- **THEN** the form shows its own message for the first failing field, the browser shows no validation bubble and no sign-in request is sent

#### Scenario: Empty email

- **WHEN** a visitor submits with an empty email or only spaces
- **THEN** "Informe seu e-mail corporativo." is shown, the email field is marked invalid and focused, and no sign-in request is sent

#### Scenario: Malformed email

- **WHEN** a visitor submits `nome@distrilux` with a password
- **THEN** "Digite um e-mail válido, como nome@distrilux.com.br." is shown, the email field is marked invalid and focused, and no sign-in request is sent

#### Scenario: Empty password

- **WHEN** a visitor submits a valid email and an empty password
- **THEN** "Informe sua senha." is shown, only the password field is marked invalid and focused, and no sign-in request is sent

#### Scenario: Editing clears the failure

- **WHEN** the visitor edits the field marked invalid
- **THEN** the field is no longer marked invalid and the message is no longer shown or announced

#### Scenario: Sign-in pending

- **WHEN** a sign-in answer is pending, including a new attempt after a failure
- **THEN** the button reads "Entrando…" and is disabled, and no failure message is shown

#### Scenario: Repeated submission

- **WHEN** the visitor presses Enter twice and clicks "Entrar" before the first answer arrives
- **THEN** exactly one sign-in request is sent

## ADDED Requirements

### Requirement: Sign-in illustration

The sign-in screen SHALL show a decorative illustration of the DistriLux plug in front of a socket, labelled "Ilustração: plugue DistriLux diante de uma tomada" and hidden from assistive technology otherwise. While the 3D scene is loading, the illustration area SHALL show only its dark background and the brand, with no static image, and the scene SHALL fade in when it is ready, except on the return after "Sair", where it SHALL be shown at once. When 3D rendering is unavailable, fails to load or stops working, a static image of the scene SHALL be shown. The form MUST be usable before the illustration is ready, and signing in MUST NOT depend on the illustration. Typing, a failed attempt or a validation message MUST NOT restart the illustration.

#### Scenario: Form usable before the scene

- **WHEN** an anonymous visitor opens the sign-in screen and the 3D scene is still loading
- **THEN** the illustration shows only its background and the brand, with no static image, and the visitor can fill in and submit the form

#### Scenario: 3D rendering unavailable

- **WHEN** the browser offers no 3D rendering, or the 3D code fails to load
- **THEN** the static image is shown and sign-in completes to the role destination

#### Scenario: 3D rendering lost

- **WHEN** 3D rendering stops working while the sign-in screen is open
- **THEN** the static image is shown again and sign-in still completes

#### Scenario: Typing does not restart the scene

- **WHEN** the visitor types, receives a validation message and a rejected-credentials message
- **THEN** the illustration keeps running without restarting its introduction

### Requirement: Illustration rest pose

At rest, the plug SHALL wait in front of the socket leaning towards it, its nose slightly down, with each pin aimed at its own socket hole. For a hole of radius 0.1 in the units of the scene, the axis of each pin, prolonged to the bottom of the recess, SHALL pass within 0.011 of the center of its hole when the plug is not floating, and SHALL stay inside the hole while it floats. The still picture shown with reduced motion SHALL be aimed in the same way. The rest inclination MUST NOT remain once the connection has aligned the plug, 100 ms after the acceptance, and MUST NOT change where the plug rests along the socket axis or where it connects.

#### Scenario: Pins aimed at the holes in the still picture

- **WHEN** the illustration shows its still picture before any sign-in
- **THEN** the prolonged axis of each pin passes within 0.011 of the center of its hole, and the plug leans nose down

#### Scenario: Pins stay aimed while floating

- **WHEN** the plug floats at rest for a minute
- **THEN** the prolonged axis of each pin stays inside its hole

#### Scenario: Aligned before insertion

- **WHEN** 100 ms or more have passed since the credentials were accepted
- **THEN** the plug is on the socket axis with no turn left, until it is connected

### Requirement: Illustration motion at rest

When motion is allowed, the illustration SHALL play a short introduction once per visit, then keep the plug floating, follow the mouse pointer with a parallax and show occasional small discharges between the plug pins and the socket. With the mouse pointer at the left or right edge of the illustration, the view SHALL turn 6.65° sideways around the scene, towards the pointer's side, and with it at the top or bottom edge 4.13° up or down, towards that edge, in proportion in between. The view SHALL return to rest when the pointer leaves. While a sign-in is pending, floating SHALL calm down and discharges SHALL become rarer. Introduction and motion speed MUST NOT depend on the frame rate. The illustration MUST stop animating while it is out of view or the page is hidden, and resume when it returns.

#### Scenario: Animation suspended out of view

- **WHEN** the illustration is scrolled out of view or the browser tab is hidden
- **THEN** no frames are drawn until it is visible again

#### Scenario: Parallax only from a mouse

- **WHEN** a touch or pen pointer moves over the illustration
- **THEN** the camera does not follow it

#### Scenario: Parallax at the edges

- **WHEN** the mouse pointer rests in a corner of the illustration
- **THEN** the view settles 6.65° sideways and 4.13° up or down from its rest view, towards that corner

#### Scenario: Pointer leaves the illustration

- **WHEN** the mouse pointer leaves the illustration
- **THEN** the view returns to its rest view

### Requirement: Connection sequence after accepted credentials

The connection sequence SHALL start only after the server accepts the credentials, and MUST NOT start for an invalid submission or any failure. Measured from the acceptance, with motion allowed and the illustration ready and in view: the plug aligns with the socket holes from 0 to 100 ms and plugs in from 100 to 350 ms, its body touching the socket rim without passing through it; at 350 ms a discharge appears at the contact and a light flash grows from it over 80 ms until it covers the screen, ending in the tone `#F4F6FA`; at 420 ms the role destination is placed under the flash, which then fades over 330 ms, ending at 750 ms when the destination's identity answer is immediate. Parallax MUST be off during the sequence. When the illustration is not ready, has fallen back to the static image, is out of view or the page is hidden, the system SHALL skip the sequence and reveal the destination at once with a fade. Once the sequence started, the destination MUST be reached even if the illustration stops drawing.

#### Scenario: Sequence timing

- **WHEN** the server accepts the credentials with the scene ready and in view
- **THEN** the flash starts 350 ms after the acceptance, the destination is placed under it 420 ms after the acceptance, and no internal page is shown earlier

#### Scenario: Plug seated against the socket

- **WHEN** the plug is connected
- **THEN** its body touches the socket rim, no part of the socket stands in front of that rim, and only the nose and the pins go past it, the nose inside the hexagonal recess and the pins at 0.30 above and below the socket axis

#### Scenario: Failure does not connect

- **WHEN** the submission is invalid or the server answers with any failure
- **THEN** no connection sequence or flash happens

#### Scenario: Scene out of view at acceptance

- **WHEN** the credentials are accepted while the illustration is out of view or the page is hidden
- **THEN** the destination is revealed without the sequence

#### Scenario: Scene not ready at acceptance

- **WHEN** the credentials are accepted before the 3D scene is ready
- **THEN** the destination is revealed without the sequence, and a scene that finishes loading later is discarded

### Requirement: Destination revealed after identity confirmation

The flash, or the plain cover used when the sequence is skipped, SHALL keep covering the screen until the destination's identity check has been answered, and SHALL start fading no later than 1,000 ms after the destination was placed under it. The fade SHALL last 330 ms with motion allowed and 400 ms with reduced motion. Internal content MUST NOT be shown before the identity is confirmed. When that check fails, the identity failure SHALL be shown; when it is answered as unauthorized, the sign-in screen SHALL be shown. While the check is still pending after the cover has faded, the page SHALL stay empty, with no loading indicator. When the sequence started but the illustration stopped being available before the contact, no flash SHALL be shown, and the plain cover SHALL appear when the destination is placed. The cover MUST NOT block interaction after it has faded and MUST NOT be announced by assistive technology.

#### Scenario: Prompt identity answer

- **WHEN** the destination's identity check is answered at once
- **THEN** the cover starts fading within one frame of the answer, has fully faded 330 ms later, and the destination title is shown

#### Scenario: Slow identity answer

- **WHEN** the destination's identity check takes 600 ms
- **THEN** the cover stays until the answer and then fades, showing the destination title

#### Scenario: Identity answer exceeds the limit

- **WHEN** the destination's identity check is still pending 1,000 ms after the destination was placed
- **THEN** the cover fades, the page stays empty with no internal content and no loading indicator, and the destination appears when the answer arrives

#### Scenario: Illustration lost before the contact

- **WHEN** 3D rendering stops working after the acceptance and before the contact
- **THEN** no flash is shown, and the destination is placed under the plain cover 420 ms after the acceptance

#### Scenario: Identity not confirmed after sign-in

- **WHEN** the destination's identity check fails with a server error, or is answered as unauthorized
- **THEN** the cover fades and the identity failure, or the sign-in screen, is shown

### Requirement: Return to sign-in after sign-out

After the user chooses "Sair" and the sign-out is confirmed or answered as unauthorized, a cover in the dark tone `#050A18` of the illustration SHALL fade in over the current page in 340 ms, or 180 ms with reduced motion, and identity MUST NOT be cleared before the cover hides the page completely. The sign-in screen, with both fields empty, SHALL stay under the cover until the illustration has painted its first picture, the 3D scene or the static image, and no later than 6,000 ms after the page was covered; the cover SHALL then fade over 600 ms, or 300 ms with reduced motion. When a 3D scene was already shown in this visit and is still usable, the return SHALL show that same scene, ready before the cover fades, without building another one. At most one 3D scene MUST exist, and it MUST NOT draw while the sign-in screen is not shown. When motion is allowed, the 3D scene SHALL appear with the plug connected, without a fade of its own, and 260 ms after it is ready the plug SHALL pull back from the socket within 1,000 ms. Any other arrival at the sign-in screen, including a reload, an ended session detected on navigation or the password creation flow, SHALL show the usual introduction instead. A sign-in submitted while the plug is pulling back SHALL be handled normally, and the connection SHALL continue from where the plug is, without a jump.

#### Scenario: Page covered before sign-out takes effect

- **WHEN** a signed-in user chooses "Sair" and the server confirms
- **THEN** a dark cover fades in over the current page, and the sign-in screen replaces it only once the cover is opaque

#### Scenario: Cover waits for the picture

- **WHEN** the sign-in screen under the cover has not painted its illustration yet
- **THEN** the cover stays, up to 6,000 ms, and starts fading right after the picture is painted

#### Scenario: Plug pulls back after sign-out

- **WHEN** the cover has faded after "Sair" with motion allowed
- **THEN** the sign-in screen is shown with empty fields, and the 3D scene is already there with the plug pulling back from the socket

#### Scenario: Scene shown again

- **WHEN** a user who saw the 3D scene before signing in chooses "Sair"
- **THEN** the same scene is shown again, without a second one being built

#### Scenario: Sign-in during the pull-back

- **WHEN** accepted credentials are submitted while the plug is pulling back
- **THEN** the plug plugs in from where it is, without a jump, and the destination is reached

#### Scenario: Ended session shows the introduction

- **WHEN** the sign-in screen is shown because the session ended on navigation
- **THEN** the usual introduction is shown, not the pull-back

### Requirement: Reduced motion

With a reduced motion preference, the illustration MUST show no introduction, floating, parallax, discharges, contact glow or flash, and MUST draw only when its content changes. After accepted credentials, the destination SHALL be revealed with a fade. After sign-out, the plug SHALL appear unplugged at once. A change of the preference while the screen is open SHALL apply at once.

#### Scenario: Still scene

- **WHEN** the sign-in screen is opened with reduced motion
- **THEN** two captures of the illustration taken one second apart are identical and no frames are drawn between them

#### Scenario: Reduced motion sign-in

- **WHEN** a visitor with reduced motion signs in with accepted credentials
- **THEN** no flash is shown and the destination is revealed with a fade

#### Scenario: Preference changed while the screen is open

- **WHEN** the visitor turns reduced motion on, and later off, with the sign-in screen open
- **THEN** the illustration stops drawing frames at once, and animates again afterwards

### Requirement: Sign-in layout across viewports

Above 860 px wide, the sign-in screen SHALL place the illustration on the left (about 60%) and the form on the right without page scroll. At 860 px or narrower, a compact illustration SHALL sit above the form, which keeps priority. At 390 px, with and without reduced motion, and with the illustration in either state, the screen MUST be usable without horizontal scrolling and MUST have no automatically detectable WCAG 2.1 A or AA violations, including during a validation or credential failure.

#### Scenario: 390 px acceptance

- **WHEN** the sign-in screen is viewed at 390 px width, with and without reduced motion, at rest and with a failure message
- **THEN** the form is reachable below a compact illustration, there is no horizontal page scroll and the accessibility scan reports no violations

#### Scenario: Wide layout

- **WHEN** the sign-in screen is viewed at 1440 × 900
- **THEN** the illustration fills the left part, the form the right part, and the page does not scroll
