import { ApiContractError, ApiError } from "@/shared/lib/api/errors";

const SERVER_REASON =
  "O servidor não conseguiu responder corretamente. Tente novamente em instantes.";
const CONNECTION_REASON =
  "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";

export function getFailureReason(error: unknown): string {
  return error instanceof ApiError || error instanceof ApiContractError
    ? SERVER_REASON
    : CONNECTION_REASON;
}
