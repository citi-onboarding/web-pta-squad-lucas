import { ApiContractError, ApiError } from "@/shared/lib/api/errors";

const SERVER_FAILURE =
  "O servidor não conseguiu responder corretamente. Tente novamente em instantes.";

const STATUS_MESSAGES: Partial<Record<number, string>> = {
  400: "Não foi possível enviar o arquivo. Escolha um único PDF e tente novamente.",
  401: "Sua sessão terminou. Entre novamente.",
  403: "Seu perfil não tem permissão para fazer a triagem.",
  413: "O arquivo excede o limite de 10 MiB.",
  422: "Não foi possível ler este arquivo",
  502: "Não foi possível concluir a triagem. Tente novamente.",
  503: "A triagem não está disponível neste ambiente.",
  504: "A triagem demorou além do limite. Tente novamente.",
};

// Chosen from the kind of failure only. Server text is never displayed.
export function getFailureMessage(error: Error) {
  if (error instanceof ApiError) {
    return STATUS_MESSAGES[error.status] ?? SERVER_FAILURE;
  }

  if (error instanceof ApiContractError) {
    return SERVER_FAILURE;
  }

  return "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";
}
