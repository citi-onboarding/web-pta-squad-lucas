import { ApiError } from "@/shared/lib/api/errors";

// Chosen from the kind of failure only. Server text is never displayed.
export function getOpenDraftFailure(error: Error) {
  if (error instanceof ApiError && error.status === 409) {
    return "O cliente não está ativo. O rascunho não foi criado.";
  }

  if (error instanceof ApiError && error.status === 400) {
    return "Não foi possível salvar os itens do rascunho. Analise o documento de novo.";
  }

  return "Não foi possível abrir o rascunho. Tente novamente.";
}
