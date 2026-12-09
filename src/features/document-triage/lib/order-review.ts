import { formatCents } from "@/shared/lib/format-cents";

import type { OrderProposal, PendingLine, TriageResult } from "../types/triage";

type ProposalLine = OrderProposal["lines"][number];
type Candidate = ProposalLine["candidates"][number];

export interface ReviewState {
  // Zero-based line index -> chosen product id.
  choices: Record<number, string>;
  // Product ids whose sum the user confirmed.
  confirmedSums: string[];
}

// The order builder limit of distinct products in a draft.
const MAX_DRAFT_PRODUCTS = 50;

export const emptyReviewState: ReviewState = {
  choices: {},
  confirmedSums: [],
};

export interface ReviewItem {
  productId: string;
  erpId: string;
  quantity: number;
  lineNumbers: number[];
  needsSumConfirmation: boolean;
  sumConfirmed: boolean;
  sumText: string | null;
}

export type LeftOutLine = PendingLine;

export interface OrderReview {
  items: ReviewItem[];
  requestItems: { productId: string; quantity: number }[];
  leftOut: LeftOutLine[];
  alerts: string[];
  alertsNotice: string | null;
  blocker: string | null;
  canOpen: boolean;
  // The customer the draft would be created for, once decided.
  customerId: string | null;
}

export function chooseCandidate(
  state: ReviewState,
  proposal: OrderProposal,
  lineIndex: number,
  productId: string,
): ReviewState {
  const line = proposal.lines[lineIndex];
  const candidate = line?.candidates.find((c) => c.productId === productId);

  if (line?.status !== "needs_choice" || !candidate?.active) return state;

  const previous = state.choices[lineIndex];

  return {
    choices: { ...state.choices, [lineIndex]: productId },
    confirmedSums: state.confirmedSums.filter(
      (id) => id !== previous && id !== productId,
    ),
  };
}

export function confirmSum(state: ReviewState, productId: string): ReviewState {
  if (state.confirmedSums.includes(productId)) return state;

  return { ...state, confirmedSums: [...state.confirmedSums, productId] };
}

export function unconfirmSum(
  state: ReviewState,
  productId: string,
): ReviewState {
  return {
    ...state,
    confirmedSums: state.confirmedSums.filter((id) => id !== productId),
  };
}

function joinLines(numbers: number[]) {
  const last = numbers[numbers.length - 1];

  return numbers.length === 1
    ? String(last)
    : `${numbers.slice(0, -1).join(", ")} e ${last}`;
}

interface LineAlert {
  lineIndex: number;
  text: string;
}

function priceText(
  lineIndex: number,
  printedCents: number,
  candidate: Candidate,
): string {
  return `Linha ${lineIndex + 1}: preço impresso ${formatCents(printedCents)}, preço do ERP ${formatCents(candidate.listPriceCents)}. Vale o preço do ERP.`;
}

function creditText(totalCents: number, availableCents: number): string {
  return `Acima do crédito disponível: itens ligados somam ${formatCents(totalCents)} e o disponível é ${formatCents(availableCents)}.`;
}

interface Group {
  candidate: Candidate;
  lineIndexes: number[];
  quantities: number[];
}

function resolve(proposal: OrderProposal, state: ReviewState) {
  const groups = new Map<string, Group>();
  const leftOut: LeftOutLine[] = [];
  // Chosen lines whose printed price differs from the chosen ERP price.
  const chosenPriceAlerts: LineAlert[] = [];

  proposal.lines.forEach((line, index) => {
    let candidate: Candidate | undefined;
    let status = line.status;

    if (line.status === "linked") {
      candidate = line.candidates[0];
    } else if (line.status === "needs_choice") {
      candidate = line.candidates.find(
        (c) => c.productId === state.choices[index],
      );
      if (candidate && !candidate.unitMatches) {
        candidate = undefined;
        status = "unit_mismatch";
      } else if (candidate && line.quantity === null) {
        status = "invalid_quantity";
      }
    }

    if (!candidate || line.quantity === null) {
      leftOut.push({
        lineNumber: index + 1,
        excerpt: line.asWritten.excerpt,
        quantity: line.asWritten.quantity,
        unit: line.asWritten.unit,
        // A linked line always has its product, so this only types the status.
        status: status === "linked" ? "not_found" : status,
      });
      return;
    }

    const group = groups.get(candidate.productId) ?? {
      candidate,
      lineIndexes: [],
      quantities: [],
    };

    if (
      line.status === "needs_choice" &&
      line.printedUnitPriceCents !== null &&
      line.printedUnitPriceCents !== candidate.listPriceCents
    ) {
      chosenPriceAlerts.push({
        lineIndex: index,
        text: priceText(index, line.printedUnitPriceCents, candidate),
      });
    }

    group.lineIndexes.push(index);
    group.quantities.push(line.quantity);
    groups.set(candidate.productId, group);
  });

  return { groups: [...groups.values()], leftOut, chosenPriceAlerts };
}

function toItem(group: Group, state: ReviewState): ReviewItem {
  const total = group.quantities.reduce((sum, quantity) => sum + quantity, 0);
  const needsSumConfirmation = group.lineIndexes.length > 1;
  const lineNumbers = group.lineIndexes.map((index) => index + 1);

  return {
    productId: group.candidate.productId,
    erpId: group.candidate.erpId,
    quantity: total,
    lineNumbers,
    needsSumConfirmation,
    sumConfirmed: state.confirmedSums.includes(group.candidate.productId),
    sumText: needsSumConfirmation
      ? `Linhas ${joinLines(lineNumbers)}: ${group.quantities.join(" + ")} = ${total}`
      : null,
  };
}

function alertText(
  alert: OrderProposal["alerts"][number],
  proposal: OrderProposal,
): string {
  const check = proposal.customerChecks.find(
    ({ customerId }) => customerId === alert.customerId,
  );
  const line =
    alert.lineIndex === null ? undefined : proposal.lines[alert.lineIndex];
  const number = (alert.lineIndex ?? 0) + 1;

  switch (alert.code) {
    case "customer_not_active":
      return "Cliente não ativo: o pedido não pode ser criado.";
    case "over_credit_limit":
      // Replaced by the review's own total (see buildOrderReview).
      return creditText(
        proposal.proposedTotalCents,
        check?.availableCreditCents ?? 0,
      );
    case "overdue_receivables":
      return `Títulos vencidos: ${check?.overdueCount ?? 0}, somando ${formatCents(check?.overdueTotalCents ?? 0)}.`;
    case "inactive_product":
      return `Linha ${number}: produto inativo, não entra no pedido.`;
    case "price_differs":
      return line?.candidates[0]
        ? priceText(
            number - 1,
            line.printedUnitPriceCents ?? 0,
            line.candidates[0],
          )
        : "";
    case "catalog_incomplete":
    case "too_many_items":
      return PROPOSAL_ALERT_TEXTS[alert.code];
  }
}

// The decided customer's alerts in the received order, with the credit alert
// computed from the draft total (linked and chosen items at the ERP price).
function customerAlerts(
  proposal: OrderProposal,
  customerId: string | null,
  check: OrderProposal["customerChecks"][number] | undefined,
  groups: Group[],
): string[] {
  const received = proposal.alerts.filter(
    (alert) =>
      alert.customerId !== null &&
      alert.customerId === customerId &&
      alert.code !== "over_credit_limit",
  );
  const texts = received.map((alert) => alertText(alert, proposal));
  const totalCents = groups.reduce(
    (sum, group) =>
      sum +
      group.quantities.reduce((total, quantity) => total + quantity, 0) *
        group.candidate.listPriceCents,
    0,
  );

  if (check && totalCents > check.availableCreditCents) {
    const position = received[0]?.code === "customer_not_active" ? 1 : 0;
    texts.splice(
      position,
      0,
      creditText(totalCents, check.availableCreditCents),
    );
  }

  return texts;
}

const PROPOSAL_ALERT_TEXTS = {
  catalog_incomplete:
    "Catálogo grande demais para ligar as linhas: confira cada item na montagem.",
  too_many_items: "Mais de 50 produtos: o rascunho aceita até 50.",
} as const;

// The alerts about the whole proposal (no customer, no line), in the received
// order, shown whatever the customer decision.
function proposalAlerts(proposal: OrderProposal): string[] {
  return proposal.alerts.flatMap(({ code, customerId, lineIndex }) =>
    customerId === null &&
    lineIndex === null &&
    (code === "catalog_incomplete" || code === "too_many_items")
      ? [PROPOSAL_ALERT_TEXTS[code]]
      : [],
  );
}

// The received line alerts and the chosen price alerts, in line order.
function lineAlerts(
  proposal: OrderProposal,
  chosenPriceAlerts: LineAlert[],
): string[] {
  const received = proposal.alerts
    .filter((alert) => alert.customerId === null && alert.lineIndex !== null)
    .map((alert) => ({
      lineIndex: alert.lineIndex ?? 0,
      text: alertText(alert, proposal),
    }));

  return [...received, ...chosenPriceAlerts]
    .sort((a, b) => a.lineIndex - b.lineIndex)
    .map(({ text }) => text);
}

type Customer = TriageResult["customer"];

function decidedCustomerId(
  customer: Customer,
  chosenCustomerId: string | null,
): string | null {
  if (customer.outcome === "confirmed") return customer.match?.id ?? null;
  if (customer.outcome === "needs_choice") return chosenCustomerId;

  return null;
}

function firstBlocker(
  customer: Customer,
  choicePending: boolean,
  check: OrderProposal["customerChecks"][number] | undefined,
  items: ReviewItem[],
): string | null {
  if (choicePending) return "Escolha o cliente.";
  if (customer.outcome === "not_found") {
    return "Cliente não encontrado: inclua o pedido pela montagem.";
  }
  if (check?.status !== "ACTIVE") {
    return "Cliente não ativo: o pedido não pode ser criado.";
  }
  if (items.some((i) => i.needsSumConfirmation && !i.sumConfirmed)) {
    return "Confirme as somas dos produtos repetidos.";
  }
  if (items.length > MAX_DRAFT_PRODUCTS) {
    return "O rascunho aceita até 50 produtos. Monte este pedido pela montagem.";
  }

  return null;
}

export function buildOrderReview({
  proposal,
  customer,
  chosenCustomerId,
  state,
}: {
  proposal: OrderProposal;
  customer: Customer;
  chosenCustomerId: string | null;
  state: ReviewState;
}): OrderReview {
  const { groups, leftOut, chosenPriceAlerts } = resolve(proposal, state);
  const items = groups.map((group) => toItem(group, state));
  const requestItems = items
    .filter(
      ({ needsSumConfirmation, sumConfirmed }) =>
        !needsSumConfirmation || sumConfirmed,
    )
    .map(({ productId, quantity }) => ({ productId, quantity }));

  const choicePending =
    customer.outcome === "needs_choice" && chosenCustomerId === null;
  const customerId = decidedCustomerId(customer, chosenCustomerId);

  const check = proposal.customerChecks.find(
    (c) => c.customerId === customerId,
  );
  const alerts = [
    ...proposalAlerts(proposal),
    ...customerAlerts(proposal, customerId, check, groups),
    ...lineAlerts(proposal, chosenPriceAlerts),
  ];
  const alertsNotice = choicePending
    ? "Escolha o cliente para ver os alertas."
    : alerts.length === 0
      ? "Nenhum alerta."
      : null;

  const blocker = firstBlocker(customer, choicePending, check, items);

  return {
    items,
    requestItems,
    leftOut,
    alerts,
    alertsNotice,
    blocker,
    canOpen: blocker === null,
    customerId,
  };
}
