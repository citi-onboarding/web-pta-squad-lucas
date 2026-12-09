import {
  formatCalendarDay,
  parseTypedCalendarDay,
} from "@/shared/lib/calendar-day";

import type { ProposedContract } from "../types/contract-proposal";
import type { ContractRegistrationBody } from "../types/contract-registration";
import type { TriageCustomer } from "../types/customer-decision";
import { formatAmountInput, parseTypedAmount } from "./amount";

// The fields of the contract form, in form order.
export const CONTRACT_FIELDS = [
  "number",
  "customer",
  "startDate",
  "endDate",
  "noticeDays",
  "autoRenew",
  "hasAmendment",
  "paymentTerms",
  "minVolumeCents",
] as const;

export type ContractField = (typeof CONTRACT_FIELDS)[number];

// What the manager sees and types; texts stay as typed until the save.
export type ContractFormValues = {
  number: string;
  customer: TriageCustomer | null;
  startDate: string;
  endDate: string;
  noticeDays: string;
  autoRenew: boolean;
  hasAmendment: boolean;
  paymentTerms: string;
  minVolume: string;
};

export type FieldError = { field: ContractField; message: string };

const NUMBER_MAX_LENGTH = 40;
const PAYMENT_TERMS_MAX_LENGTH = 500;
const NOTICE_DAYS_MAX = 365;

const messages = {
  numberBlank: "Informe o número do contrato.",
  numberLong: `Use no máximo ${NUMBER_MAX_LENGTH} caracteres.`,
  customer: "Escolha o cliente do contrato.",
  dateFormat: "Informe a data no formato dd/mm/aaaa.",
  dateNonexistent: "Esta data não existe.",
  endBeforeStart: "O fim da vigência não pode ser anterior ao início.",
  noticeDays: `Informe o aviso prévio em dias, de 0 a ${NOTICE_DAYS_MAX}.`,
  paymentBlank: "Informe as condições de pagamento.",
  paymentLong: `Use no máximo ${PAYMENT_TERMS_MAX_LENGTH} caracteres.`,
  amountFormat: "Informe o valor no formato 35.000,00.",
  amountMaximum: "O valor máximo é R$ 21.474.836,47.",
} as const;

export function formValuesFromProposal(
  proposed: ProposedContract,
): ContractFormValues {
  const { customer } = proposed;

  return {
    number: proposed.number ?? "",
    customer: customer.outcome === "confirmed" ? customer.match : null,
    startDate: proposed.startDate ? formatCalendarDay(proposed.startDate) : "",
    endDate: proposed.endDate ? formatCalendarDay(proposed.endDate) : "",
    noticeDays: proposed.noticeDays === null ? "" : String(proposed.noticeDays),
    autoRenew: proposed.autoRenew,
    hasAmendment: proposed.hasAmendment,
    paymentTerms: proposed.paymentTerms ?? "",
    minVolume:
      proposed.minVolumeCents === null
        ? ""
        : formatAmountInput(proposed.minVolumeCents),
  };
}

function textError(
  text: string,
  maxLength: number,
  blank: string,
  long: string,
) {
  const trimmed = text.trim();

  if (!trimmed) {
    return blank;
  }

  return trimmed.length > maxLength ? long : null;
}

function dateError(typed: string) {
  const day = parseTypedCalendarDay(typed);

  if (day.ok) {
    return null;
  }

  return day.reason === "format"
    ? messages.dateFormat
    : messages.dateNonexistent;
}

function parseNoticeDays(typed: string) {
  const trimmed = typed.trim();

  if (!/^\d+$/.test(trimmed) || Number(trimmed) > NOTICE_DAYS_MAX) {
    return null;
  }

  return Number(trimmed);
}

function endDateError(values: ContractFormValues) {
  const end = parseTypedCalendarDay(values.endDate);

  if (!end.ok) {
    return dateError(values.endDate);
  }

  const start = parseTypedCalendarDay(values.startDate);

  // YYYY-MM-DD strings compare in calendar order.
  return start.ok && end.value < start.value ? messages.endBeforeStart : null;
}

function amountError(typed: string) {
  const amount = parseTypedAmount(typed);

  if (amount.ok) {
    return null;
  }

  return amount.reason === "format"
    ? messages.amountFormat
    : messages.amountMaximum;
}

// Mirrors the body rules of the registration; errors come in form order.
export function checkContractForm(values: ContractFormValues): FieldError[] {
  const errors: Partial<Record<ContractField, string | null>> = {
    number: textError(
      values.number,
      NUMBER_MAX_LENGTH,
      messages.numberBlank,
      messages.numberLong,
    ),
    customer: values.customer ? null : messages.customer,
    startDate: dateError(values.startDate),
    endDate: endDateError(values),
    noticeDays:
      parseNoticeDays(values.noticeDays) === null ? messages.noticeDays : null,
    paymentTerms: textError(
      values.paymentTerms,
      PAYMENT_TERMS_MAX_LENGTH,
      messages.paymentBlank,
      messages.paymentLong,
    ),
    minVolumeCents: amountError(values.minVolume),
  };

  return CONTRACT_FIELDS.flatMap((field) => {
    const message = errors[field];

    return message ? [{ field, message }] : [];
  });
}

// Builds the registration body from a form that passed `checkContractForm`.
export function buildRegistrationBody(
  values: ContractFormValues,
): ContractRegistrationBody {
  const start = parseTypedCalendarDay(values.startDate);
  const end = parseTypedCalendarDay(values.endDate);
  const noticeDays = parseNoticeDays(values.noticeDays);
  const amount = parseTypedAmount(values.minVolume);

  if (
    checkContractForm(values).length > 0 ||
    !values.customer ||
    !start.ok ||
    !end.ok ||
    noticeDays === null ||
    !amount.ok
  ) {
    throw new Error("The contract form must pass its checks before saving.");
  }

  return {
    number: values.number.trim(),
    customerId: values.customer.id,
    startDate: start.value,
    endDate: end.value,
    noticeDays,
    autoRenew: values.autoRenew,
    hasAmendment: values.hasAmendment,
    paymentTerms: values.paymentTerms.trim(),
    minVolumeCents: amount.cents,
  };
}

// Whether the manager changed any value or the customer filled from the proposal.
export function hasFormChanged(
  initial: ContractFormValues,
  current: ContractFormValues,
) {
  return (
    initial.customer?.id !== current.customer?.id ||
    initial.number !== current.number ||
    initial.startDate !== current.startDate ||
    initial.endDate !== current.endDate ||
    initial.noticeDays !== current.noticeDays ||
    initial.autoRenew !== current.autoRenew ||
    initial.hasAmendment !== current.hasAmendment ||
    initial.paymentTerms !== current.paymentTerms ||
    initial.minVolume !== current.minVolume
  );
}
