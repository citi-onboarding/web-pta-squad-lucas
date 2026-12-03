## Context

The draft detail already returns `product.active` for each saved item, and an item save that includes an inactive or missing product is refused with the `urn:distrilux:problem:invalid-draft-product` problem type. The editor drops `active` when it maps items to editable lines and shows every non-transient save failure with the same generic text.

## Goals / Non-Goals

**Goals:** Make an inactive line visible and removable, explain the refusal specifically, and keep server text out of the UI.

**Non-Goals:** Automatic removal of inactive lines; changes to the API.

## Decisions

1. Carry `active` on each editable line. Lines added from search are active by definition, because search only returns active products. Alternative rejected: looking up activity from the last saved draft at render time, which loses the flag while a pending edit is shown.
2. Map `invalid-draft-product` to its own message next to the existing problem-type mapping. Keep it non-transient, so no retry of the same items is offered.
3. Replace the unavailable-draft text with a role-neutral sentence, because managers have no portfolio.

## Risks / Trade-offs

- [A product can become inactive while the editor is open, before a reload] → The save refusal message explains the cause; reopening the draft flags the line.
