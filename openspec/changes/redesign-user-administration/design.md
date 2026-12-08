## Context

`src/features/user-administration` owns the page and its dialogs; `ModalDialog` (`src/shared/components`) wraps the native `dialog`. The redesign is implemented in the working tree and was approved in the preview. One difference from João's decisions remains in the code: the list opens in "Ordem padrão" (the server order), while João approved ordering by last access (2026-12-06).

## Goals / Non-Goals

**Goals:** the behaviour in the delta spec with the same endpoints and invitation rules.

**Non-Goals:** presence, editing users, backend fields.

## Decisions

### D1. Ordering by last sign-in, most recent first

The list opens ordered by `lastLoginAt`, most recent first; users without a sign-in go last (first in the oldest order); `Array#sort` is stable, so ties keep the server order. Green changes the initial value in `users-page.tsx` from `default` to `recent` and removes the "Ordem padrão" option, because with a default by last access the label would no longer describe the server order. Rejected: keeping "Ordem padrão" as the default (João's decision); a server-side order parameter (backend change). If João wants to keep the server order as a third option, it returns with another label without changing the rest of the spec.

### D2. Filtered rows fold away

Every row stays in the table; rows that stop matching collapse with a short cascade and become `inert` and `aria-hidden`, so they leave the reading and tab order at once while the animation runs. Reduced motion removes the animation. Rejected: unmounting rows (no smooth return while typing).

### D3. Own field validation

The registration form uses `noValidate` and checks name, email (`validity` of the email input), profile and ERP seller in the dialog, with messages linked by `aria-describedby`, `aria-invalid` and focus on the first invalid field. Server conflicts use the same slots. The ERP seller field is rendered only for sellers, so it can never send a stale name. Rejected: browser validation bubbles (look differs per browser and cannot be styled; the sign-in redesign made the same choice).

### D4. Delta against an unarchived base

`openspec/specs/user-administration` does not exist; the base requirements are ADDED by `s1-04-web-user-administration`, still active. The MODIFIED blocks copy the full requirements with identical headers and keep every base scenario name, adding new ones. `openspec validate --strict` does not check MODIFIED headers against a base, so archiving `s1-04-web-user-administration` first is a hard dependency, re-checked in a scratch copy of `openspec/` in Consolidation.

### D5. Focus return in the shared dialog

`ModalDialog` reads the active element when it first renders and focuses it again on unmount if it is still connected. This benefits every dialog of the portal, the price review of `redesign-order-builder` included. When the registration dialog is replaced by the link dialog, the original opener may no longer be the active element; the spec only promises the return for a dialog closed directly, and the e2e records what happens after "Concluir".

### D6. No ADR

Local to the feature and the shared dialog; reversible.

## Risks / Trade-offs

- [Narrow screens scroll the table inside its region instead of stacking labelled values] → the region is focusable and named; the base scenario is modified accordingly and the e2e checks it at 390 px.
- ["Último acesso" means the last sign-in, not the last activity] → kept as in F02; session activity is not exposed by the API.
- [States never seen in the preview: "Gerar novo link" dialog, "Link copiado"] → covered by e2e and captures, as João decided.

## Migration Plan

No migration. Rollback is reverting the merge.
