## Context

The authenticated routes already share `AppShell` and use the same selector, editor and API client. The builder currently admits only sellers and its response validator expects a seller UUID.

## Goals / Non-Goals

**Goals:** Reuse the existing draft flow for managers and allow valid draft responses with an empty seller assignment.

**Non-Goals:** Customer detail and its entry button, seller assignment controls, credit blocking or ERP submission.

## Decisions

1. Admit `SELLER` and `MANAGER` at the builder route and keep the existing API as the source of draft access. Reusing the same selector and editor keeps retry, validation and autosave behavior consistent.
2. Accept a nullable `sellerId` in the shared draft response validator for reads and saves. Derive the actor from the already authenticated route. Include the actor ID and role in draft list and detail query identities and in autosave cache updates. Continue sharing catalog results because search results are independent of the authorized role.
3. Use the existing sign-out cache cleanup. Remount draft controls when the authenticated actor changes so a pending edit stays in its original session context.

## Risks / Trade-offs

- A seller can open the same customer URL after a manager. Scope the cached draft data to the actor and verify a cross-session transition in a router test.
- A new web bundle used with the old backend will receive a safe access refusal for a manager. Verify both components before announcing availability.
