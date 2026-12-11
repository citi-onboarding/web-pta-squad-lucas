## Why

An order above the available credit stops at "the credit does not allow this order", and the seller has nothing to do next. F08 (RN-03 and RN-12) lets the seller forward it to finance with a justification, and finance approves it for the ERP or rejects it with a reason. The finance menu already lists "Fila do financeiro", which is still a placeholder. The backend change `s3-07-finance-approval` adds the API.

## What Changes

- In the order builder, a submission refused for insufficient credit offers "Encaminhar ao financeiro" with a mandatory justification. After the forward the seller lands on the order detail, which shows "Aguardando financeiro".
- The page `/financeiro/fila` lists the waiting orders with customer, seller, total, available credit, excess and justification, and lets finance approve (the order goes to the ERP) or reject with a mandatory reason.
- My orders names the finance steps in the history and shows the justification and the rejection reason in the detail.

Out of scope: notifications, editing a waiting order, reopening a rejected order, the mobile app, and pagination of the queue.

## Capabilities

### New Capabilities

- `finance-queue`: the finance page that lists orders above the limit and records approval or rejection.

### Modified Capabilities

- `orders`: forward a credit-blocked draft to finance, and show the finance decision in the order detail.

## Impact

- **API contract:** consumes `POST /api/v1/orders/{id}/forward`, `GET /api/v1/orders/finance-queue`, `POST /api/v1/orders/{id}/approve`, `POST /api/v1/orders/{id}/reject`, and the new nullable `justification` and `rejectionReason` of `GET /api/v1/orders/mine/{id}`. Missing fields from an older backend are read as null.
- **Business:** RN-03, RN-07 and RN-12 become usable end to end; the approval itself is enforced by the backend.
- **Security:** only the `FINANCE` menu shows the queue; the backend refuses any other role. No justification or reason is logged.
