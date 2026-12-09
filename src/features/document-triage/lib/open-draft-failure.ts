import { ApiError } from "@/shared/lib/api/errors";

import { DraftItemsError } from "../api/order-draft";

const GENERIC = "Não foi possível abrir o rascunho. Tente novamente.";

function statusOf(error: Error) {
  return error instanceof ApiError ? error.status : null;
}

// Chosen from the failed request and the kind of failure only. Server text is
// never displayed.
export function getOpenDraftFailure(error: Error) {
  if (error instanceof DraftItemsError) {
    switch (statusOf(error.cause)) {
      case 400:
        return "O rascunho foi criado sem os itens, que foram recusados. Analise o documento de novo: a nova tentativa usa o mesmo rascunho.";
      case 409:
        return "O rascunho foi criado, mas já não aceita alterações. Confira-o em Meus pedidos.";
      default:
        return GENERIC;
    }
  }

  switch (statusOf(error)) {
    case 409:
      return "O cliente não está ativo. O rascunho não foi criado.";
    case 404:
      return "Cliente não encontrado na sua carteira. O rascunho não foi criado.";
    default:
      return GENERIC;
  }
}
