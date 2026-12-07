import { ApiContractError, ApiError } from "@/shared/lib/api/errors";

import type { ContractField } from "./contract-form";
import { problemFields } from "./registration-problem";

export type RegistrationFailure = {
  // The fields the message is shown at; none means above "Salvar contrato".
  fields: ContractField[];
  message: string;
  // A 401 or 403: the application checks the session again.
  checksSession: boolean;
  // A 201 outside the contract: the contract may be stored.
  mayBeSaved: boolean;
  // How a message above "Salvar contrato" is shown.
  tone: "error" | "attention";
};

const SERVER_FAILURE =
  "O servidor não conseguiu responder corretamente. Tente novamente em instantes.";

function failure(
  message: string,
  fields: ContractField[] = [],
  flags: Partial<
    Pick<RegistrationFailure, "checksSession" | "mayBeSaved">
  > = {},
): RegistrationFailure {
  return {
    fields,
    message,
    checksSession: false,
    mayBeSaved: false,
    ...flags,
    // The contract may be stored, which is not an error to fix.
    tone: flags.mayBeSaved ? "attention" : "error",
  };
}

function refusal(error: ApiError): RegistrationFailure {
  switch (error.status) {
    case 400: {
      const fields = problemFields(error.body);

      return fields.length > 0
        ? failure(
            "O servidor não aceitou este valor. Confira e tente novamente.",
            fields,
          )
        : failure(
            "Não foi possível salvar o contrato. Confira os campos e tente novamente.",
          );
    }
    case 401:
      return failure("Sua sessão terminou. Entre novamente.", [], {
        checksSession: true,
      });
    case 403:
      return failure(
        "Seu perfil não tem permissão para cadastrar contratos.",
        [],
        { checksSession: true },
      );
    case 404:
      return failure(
        "Este cliente não foi encontrado. Escolha outro cliente.",
        ["customer"],
      );
    case 409:
      return failure(
        "Já existe um contrato com este número. Confira a lista de contratos.",
        ["number"],
      );
    default:
      return failure(SERVER_FAILURE);
  }
}

// Chosen from the kind of failure only. Server text is never displayed.
export function registrationFailure(error: Error): RegistrationFailure {
  if (error instanceof ApiError) {
    return refusal(error);
  }

  if (error instanceof ApiContractError) {
    return error.status === 201
      ? failure(
          "O contrato pode ter sido salvo, mas a resposta veio incompleta. Confira a lista de contratos antes de tentar de novo.",
          [],
          { mayBeSaved: true },
        )
      : failure(SERVER_FAILURE);
  }

  return failure(
    "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.",
  );
}
