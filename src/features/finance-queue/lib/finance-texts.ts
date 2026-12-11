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

export function decisionFailureText(error: Error, retried = false) {
  const body = error instanceof ApiError ? error.body : null;
  const type =
    body && typeof body === "object" && "type" in body ? body.type : null;

  if (type === decidedType && retried) {
    return "Este pedido mudou. A fila foi atualizada.";
  }

  return type === decidedType
    ? "Este pedido já foi decidido. A fila foi atualizada."
    : "Não foi possível registrar a decisão. Tente de novo.";
}
