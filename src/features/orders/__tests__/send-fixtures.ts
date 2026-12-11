// Invented data following the "API payloads" section of the s2-06-order-send
// design. Relative imports keep this file usable from Playwright.
import { allowed, creditDraft } from "./credit-fixtures";
import { buildDraft, buildItem, detergent, firstDraft, soap } from "./fixtures";

export const loadedRevision = "rev-a1f3";
export const nextRevision = "rev-9c0e";
export const confirmationId = "confirm-77b2";
export const latestConfirmationId = "confirm-e410";
export const erpOrderNumber = 4821;

export type ProblemCode =
  | "order-draft-changed"
  | "order-not-editable"
  | "order-price-changed"
  | "order-credit-blocked"
  | "order-items-invalid"
  | "order-erp-refused"
  | "order-send-unavailable"
  | "order-send-uncertain"
  | "order-send-rate-limited"
  | "order-finance-resend";

export type CreditBlock =
  | {
      kind: "customer-not-active";
      customerStatus: "BLOCKED" | "INACTIVE" | "PROSPECT";
    }
  | {
      kind: "insufficient-credit";
      totalCents: number;
      availableCreditCents: number;
      excessCents: number;
    };

export type Violation = {
  code:
    | "empty"
    | "too-many-items"
    | "quantity-out-of-range"
    | "product-unavailable";
  productId: string | null;
};

export type Reason = {
  code: "customer" | "product" | "quantity" | "items" | "other";
  productId: string | null;
};

export type PriceChange = {
  confirmationId: string;
  items: {
    productId: string;
    oldUnitPriceCents: number;
    newUnitPriceCents: number;
  }[];
  totalCents: number;
};

export type Snapshot = {
  orderId: string;
  status:
    | "DRAFT"
    | "SENDING"
    | "SEND_ERROR"
    | "SENT_TO_ERP"
    | "CREDIT_BLOCKED"
    | "AWAITING_FINANCE"
    | "APPROVED"
    | "REJECTED";
  draftRevision: string | null;
  erpOrderNumber: number | null;
  reviewedTotalCents: number;
  erpTotalCents: number | null;
  erpPriceDiffers: boolean;
  nextAction: "none" | "wait" | "retry-send" | "reconcile";
  // Absent in answers of the previous backend; read as false (S3-07 D7).
  financeApproved?: boolean;
  priceChange: PriceChange | null;
  outcome: {
    code: ProblemCode;
    creditDecision?: CreditBlock;
    violations?: Violation[];
    priceChange?: PriceChange;
    reasons?: Reason[];
  } | null;
  history: {
    previousStatus: Snapshot["status"] | null;
    nextStatus: Snapshot["status"];
    actorId: string;
    occurredAt: string;
    reason: string | null;
    priceDifference: {
      reviewedTotalCents: number;
      erpTotalCents: number;
      differenceCents: number;
    } | null;
  }[];
};

export function snapshot(changes: Partial<Snapshot> = {}): Snapshot {
  return {
    orderId: firstDraft.id,
    status: "DRAFT",
    draftRevision: loadedRevision,
    erpOrderNumber: null,
    reviewedTotalCents: 1500,
    erpTotalCents: null,
    erpPriceDiffers: false,
    nextAction: "none",
    priceChange: null,
    outcome: null,
    history: [],
    ...changes,
  };
}

export const sending = snapshot({
  draftRevision: null,
  status: "SENDING",
  nextAction: "wait",
});

export const sent = snapshot({
  draftRevision: null,
  status: "SENT_TO_ERP",
  erpOrderNumber,
  erpTotalCents: 1500,
});

export const retryable = snapshot({
  draftRevision: null,
  status: "SEND_ERROR",
  nextAction: "retry-send",
  outcome: { code: "order-send-unavailable" },
});

export const uncertain = snapshot({
  draftRevision: null,
  status: "SEND_ERROR",
  nextAction: "reconcile",
  outcome: { code: "order-send-uncertain" },
});

// The ERP refused the order: it reads as an editable draft again.
export function refused(reasons: Reason[]) {
  return snapshot({ outcome: { code: "order-erp-refused", reasons } });
}

export function problemBody(
  code: ProblemCode,
  fields: object = {},
  status = 409,
) {
  return {
    type: `urn:distrilux:problem:${code}`,
    title: "Server title",
    detail: "SERVER DETAIL",
    status,
    ...fields,
  };
}

export const sendDraft = {
  ...creditDraft(3, 2000, allowed),
  draftRevision: loadedRevision,
};

// Two lines whose price changes cancel out: the total stays R$ 24,00.
function pricedDraft(
  draftRevision: string,
  soapCents: number,
  detergentCents: number,
) {
  return {
    ...buildDraft(
      firstDraft.id,
      [buildItem(soap, 3, soapCents), buildItem(detergent, 1, detergentCents)],
      5000,
    ),
    draftRevision,
  };
}

export const beforePriceChange = pricedDraft(loadedRevision, 500, 900);
export const afterPriceChange = pricedDraft(nextRevision, 600, 600);

export const priceChange: PriceChange = {
  confirmationId,
  items: [
    { productId: soap.id, oldUnitPriceCents: 500, newUnitPriceCents: 600 },
    {
      productId: detergent.id,
      oldUnitPriceCents: 900,
      newUnitPriceCents: 600,
    },
  ],
  totalCents: 2400,
};

export const pendingReview = snapshot({
  draftRevision: nextRevision,
  reviewedTotalCents: 2400,
  priceChange,
});
