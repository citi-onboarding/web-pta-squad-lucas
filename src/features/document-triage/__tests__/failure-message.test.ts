import { describe, expect, it } from "vitest";

import { ApiContractError, ApiError } from "@/shared/lib/api/errors";

import { getFailureMessage } from "../lib/failure-message";

const SERVER_TEXT = "internal detail from the server";
const SERVER_FAILURE =
  "O servidor não conseguiu responder corretamente. Tente novamente em instantes.";
const CONNECTION_FAILURE =
  "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";

function failure(status: number) {
  return {
    status,
    url: "https://api.example.com/api/v1/triage",
    body: { title: SERVER_TEXT, detail: SERVER_TEXT, message: SERVER_TEXT },
  };
}

// Equality with a fixed text also proves that no server text is returned.
describe("getFailureMessage", () => {
  it.each([
    [
      400,
      "Não foi possível enviar o arquivo. Escolha um único PDF e tente novamente.",
    ],
    [401, "Sua sessão terminou. Entre novamente."],
    [403, "Seu perfil não tem permissão para fazer a triagem."],
    [413, "O arquivo excede o limite de 10 MiB."],
    [422, "Não foi possível ler este arquivo"],
    [502, "Não foi possível concluir a triagem. Tente novamente."],
    [503, "A triagem não está disponível neste ambiente."],
    [504, "A triagem demorou além do limite. Tente novamente."],
  ])("maps status %i to its own message", (status, message) => {
    expect(getFailureMessage(new ApiError(SERVER_TEXT, failure(status)))).toBe(
      message,
    );
  });

  it.each([429, 500])(
    "uses the general server message for status %i",
    (status) => {
      expect(
        getFailureMessage(new ApiError(SERVER_TEXT, failure(status))),
      ).toBe(SERVER_FAILURE);
    },
  );

  it("uses the general server message for an answer outside the contract", () => {
    const error = new ApiContractError(SERVER_TEXT, {
      ...failure(200),
      issues: [],
    });

    expect(getFailureMessage(error)).toBe(SERVER_FAILURE);
  });

  it.each([
    ["no connection", new TypeError("Failed to fetch")],
    ["no answer in time", new DOMException("Timed out.", "TimeoutError")],
  ])("uses the connection message for %s", (_, error) => {
    expect(getFailureMessage(error)).toBe(CONNECTION_FAILURE);
  });
});
