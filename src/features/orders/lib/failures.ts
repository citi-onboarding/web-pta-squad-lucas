import { ApiError } from "@/shared/lib/api/errors";

import { refusalSchema } from "../types/submission";
import type { Refusal } from "../types/submission";

const problemPrefix = "urn:distrilux:problem:";
const notEditableType = `${problemPrefix}order-not-editable`;
const notForwardableType = `${problemPrefix}order-not-forwardable`;
const inactiveCustomerType = `${problemPrefix}customer-not-active`;
const invalidProductType = `${problemPrefix}invalid-draft-product`;

function problemType(error: Error) {
  if (!(error instanceof ApiError)) {
    return undefined;
  }

  const { body } = error;

  return body && typeof body === "object" && "type" in body
    ? body.type
    : undefined;
}

// Connection, contract and server failures can succeed when tried again.
export function isTransient(error: Error) {
  return (
    !(error instanceof ApiError) ||
    error.status >= 500 ||
    error.status === 408 ||
    error.status === 429
  );
}

// The backend refused the request for its rate; it started nothing.
export function isRateLimited(error: Error | null) {
  return error instanceof ApiError && error.status === 429;
}

// Why the server refused the items of a save. Server text is never displayed.
export function getSaveRefusal(error: Error) {
  if (problemType(error) === invalidProductType) {
    return "Há um produto inativo no pedido. Remova os itens marcados como inativos para salvar.";
  }

  return "O servidor recusou os itens. Revise o pedido.";
}

export function isSessionRefusal(error: Error | null) {
  return (
    error instanceof ApiError && (error.status === 401 || error.status === 403)
  );
}

// The submission refusal of a problem response, when it is a known one.
export function getRefusal(error: Error | null): Refusal | null {
  const type = error ? problemType(error) : undefined;

  if (typeof type !== "string" || !type.startsWith(problemPrefix)) {
    return null;
  }

  const parsed = refusalSchema.safeParse({
    ...((error as ApiError).body as object),
    code: type.slice(problemPrefix.length),
  });

  return parsed.data ?? null;
}

// Why the actor lost access to the order, or null when access remains.
export function getAccessReason(error: Error | null) {
  return error && problemType(error) !== notEditableType
    ? getBlockedReason(error)
    : null;
}

export const notEditableReason =
  "Este pedido não é mais um rascunho e não pode ser editado.";

export function isNotEditable(error: Error | null) {
  return error !== null && problemType(error) === notEditableType;
}

// Finance can no longer receive this order (S3-07).
export function isNotForwardable(error: Error) {
  return problemType(error) === notForwardableType;
}

// Why the draft can no longer be edited, or null when it still can.
// Server text is never displayed.
export function getBlockedReason(error: Error) {
  if (problemType(error) === notEditableType) {
    return notEditableReason;
  }

  if (problemType(error) === inactiveCustomerType) {
    return "O cliente não está ativo, por isso não é possível criar um pedido.";
  }

  if (error instanceof ApiError && error.status === 404) {
    return "Este rascunho está indisponível ou você não tem mais acesso a ele.";
  }

  if (isSessionRefusal(error)) {
    return "Seu acesso mudou. Este rascunho está indisponível.";
  }

  return null;
}
