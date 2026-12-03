import { ApiError } from "@/shared/lib/api/errors";

const notEditableType = "urn:distrilux:problem:order-not-editable";
const inactiveCustomerType = "urn:distrilux:problem:customer-not-active";
const invalidProductType = "urn:distrilux:problem:invalid-draft-product";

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

// Why the draft can no longer be edited, or null when it still can.
// Server text is never displayed.
export function getBlockedReason(error: Error) {
  if (problemType(error) === notEditableType) {
    return "Este pedido não é mais um rascunho e não pode ser editado.";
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
