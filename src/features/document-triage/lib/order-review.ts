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

interface Group {
  candidate: Candidate;
  lineIndexes: number[];
  quantities: number[];
}

function resolve(proposal: OrderProposal, state: ReviewState) {
  const groups = new Map<string, Group>();
  const leftOut: LeftOutLine[] = [];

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

    group.lineIndexes.push(index);
    group.quantities.push(line.quantity);
    groups.set(candidate.productId, group);
  });

  return { groups: [...groups.values()], leftOut };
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
      return `Acima do crédito disponível: itens ligados somam ${formatCents(proposal.proposedTotalCents)} e o disponível é ${formatCents(check?.availableCreditCents ?? 0)}.`;
    case "overdue_receivables":
      return `Títulos vencidos: ${check?.overdueCount ?? 0}, somando ${formatCents(check?.overdueTotalCents ?? 0)}.`;
    case "inactive_product":
      return `Linha ${number}: produto inativo, não entra no pedido.`;
    case "price_differs":
      return `Linha ${number}: preço impresso ${formatCents(line?.printedUnitPriceCents ?? 0)}, preço do ERP ${formatCents(line?.candidates[0]?.listPriceCents ?? 0)}. Vale o preço do ERP.`;
  }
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
  const { groups, leftOut } = resolve(proposal, state);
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

  const alerts = proposal.alerts
    .filter(
      (alert) => alert.customerId === null || alert.customerId === customerId,
    )
    .map((alert) => alertText(alert, proposal));
  const alertsNotice = choicePending
    ? "Escolha o cliente para ver os alertas."
    : alerts.length === 0
      ? "Nenhum alerta."
      : null;

  const check = proposal.customerChecks.find(
    (c) => c.customerId === customerId,
  );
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
