import { ApiError } from "@/shared/lib/api/errors";
import { parseAbsolute } from "@/shared/lib/datetime";

import type { ApprovalResult } from "../types/finance-queue";

const decidedType = "urn:distrilux:problem:order-not-awaiting-finance";

const dateTime = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// "DD/MM/YYYY às HH:mm" in Recife.
export function formatForwardedAt(instant: string) {
  const parts = dateTime.formatToParts(parseAbsolute(instant));
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${value("day")}/${value("month")}/${value("year")} às ${value("hour")}:${value("minute")}`;
}

export function approvalText(result: ApprovalResult) {
  if (result.status === "SENT_TO_ERP") {
    return `Pedido aprovado e enviado ao ERP com o número ${String(result.erpOrderNumber)}.`;
  }
  if (result.status === "DRAFT") {
    return "Pedido aprovado, mas o envio foi recusado e voltou ao vendedor como rascunho.";
  }

  return "Pedido aprovado, mas o ERP ainda não recebeu. Tente de novo.";
}

function problemType(error: Error) {
  const body = error instanceof ApiError ? error.body : null;

  return body && typeof body === "object" && "type" in body ? body.type : null;
}

// Another finance user decided first: the order left the queue.
export function isAlreadyDecided(error: Error) {
  return problemType(error) === decidedType;
}

// No answer, a server failure or an unreadable answer: the server stores the
// approval before it calls the ERP, so it may be recorded.
function isUncertain(error: Error) {
  return (
    !(error instanceof ApiError) || error.status >= 500 || error.status === 408
  );
}

export function approvalFailureText(error: Error, retried = false) {
  return isUncertain(error)
    ? "Não foi possível confirmar a aprovação agora. A fila foi atualizada; confira o pedido antes de tentar de novo."
    : decisionFailureText(error, retried);
}

export function decisionFailureText(error: Error, retried = false) {
  const type = problemType(error);

  if (type === decidedType && retried) {
    return "Este pedido mudou. A fila foi atualizada.";
  }

  return type === decidedType
    ? "Este pedido já foi decidido. A fila foi atualizada."
    : "Não foi possível registrar a decisão. Tente de novo.";
}
