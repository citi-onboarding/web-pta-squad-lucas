## Context

The web app already has a session-aware API client and role-based navigation. S2-02 will add the customer detail page. The backend S2-01 change defines the order, product and Problem Details payloads.

## Goals / Non-Goals

**Goals:** Provide a direct and reloadable way to choose and edit a customer draft with reliable save feedback.

**Non-Goals:** The customer detail page belongs to S2-02 and the general order list to S2-09. The credit and ERP submission actions belong to S2-04 and S2-06.

## Decisions

### Routing and handoff

The customer detail page can link to `/pedidos/novo?clienteId=<id>`. The seller sees existing drafts for that customer and can create one from the same entry page. After selecting or creating a draft, use the canonical editor URL `/pedidos/:id/editar`. This preserves deep links and leaves `/pedidos/:id` available for read-only order detail. Keep route guards and composition in `src/app`, with API calls, query options and builder UI under `src/features/orders`.

Use compact draft labels based on the available order ID together with the total and update time. The selector shows only the requested customer's drafts from `GET /api/v1/orders?customerId=<id>&status=DRAFT`. The builder can be verified through its direct entry route while S2-02 is in flight.

### Requests and autosave

Generate a new UUID for each explicit creation action. Keep the attempt ID while the request is pending or retryable and guard against duplicate clicks. On `201` or `200`, navigate to the editor URL for the returned ID, where the order's current editability is verified. A creation replay that returns `404` after portfolio loss stays at the entry page and displays that the draft is unavailable. If creation succeeds but the editor read returns `409 order-not-editable`, display the reason without exposing item controls or starting autosave. A deliberate new creation uses a fresh UUID.

Use the injected API client and validate backend responses with Zod. TanStack Query holds saved remote state. Keep only in-progress input and save status in the editor. Serialize full item replacements per draft and preserve the newest unsaved edit if an earlier response arrives. A transient failure keeps the pending edit visible for retry. A change in role, access or order status exits the editable flow with an appropriate explanation.

### Product and totals display

Submit product IDs and quantities. Combine repeated products in the editor and replace the displayed saved price, subtotal and total with the API response on a successful save. Format monetary values in reais. Keep total and available credit visible together at narrow widths and use text in addition to color to indicate an excess. Leave the order action area ready for S2-04.

## Risks / Trade-offs

- A save can fail or be interrupted during navigation. Expose saving, saved and failure states and keep unacknowledged changes visible while the editor stays open.
- The customer-page link and real portfolio sync may land separately. Verify the entry route with linked test customers and coordinate the exact handoff with S2-02.

## Migration Plan

Ship the web feature with the matching backend endpoints available. The developer can verify the core flows using MSW and Playwright before the customer detail page is integrated.
