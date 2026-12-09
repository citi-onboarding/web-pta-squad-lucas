import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { contracts } from "@/features/contracts/__tests__/fixtures";
import {
  contractResult,
  registeredIpojuca,
} from "@/features/document-triage/__tests__/contract-fixtures";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import {
  expectSignedOut,
  handleSession,
  renderAt,
  unauthorized,
} from "./testing/router-harness";

const TRIAGE_URL = apiUrl("api/v1/triage");
const CONTRACTS_URL = apiUrl("api/v1/contracts");

// The list before the save lacks CF-2025-019; after it, the server has it.
const listBefore = contracts.filter(({ number }) => number !== "CF-2025-019");

function handleServer(register: () => Response) {
  const listRequests: Request[] = [];
  const registrations: Request[] = [];
  let isSaved = false;

  server.use(
    http.post(TRIAGE_URL, () => HttpResponse.json(contractResult())),
    http.get(CONTRACTS_URL, ({ request }) => {
      listRequests.push(request.clone());

      return HttpResponse.json(isSaved ? contracts : listBefore);
    }),
    http.post(CONTRACTS_URL, ({ request }) => {
      registrations.push(request.clone());
      const response = register();
      isSaved = response.status === 201;

      return response;
    }),
  );

  return { listRequests, registrations };
}

const created = () => HttpResponse.json(registeredIpojuca, { status: 201 });

async function triage() {
  await screen.findByRole("heading", {
    level: 1,
    name: "Triagem de documentos",
  });
  const actor = userEvent.setup();
  await actor.upload(
    document.querySelector<HTMLInputElement>('input[type="file"]')!,
    new File(["%PDF-1.7 test"], "contrato.pdf", { type: "application/pdf" }),
  );
  await actor.click(
    screen.getByRole("button", { name: "Enviar para triagem" }),
  );
  await screen.findByRole("button", { name: "Salvar contrato" });

  return actor;
}

async function triageAndSave() {
  const actor = await triage();
  await actor.click(screen.getByRole("button", { name: "Salvar contrato" }));

  return actor;
}

async function findContractRow(number: string) {
  const table = await screen.findByRole("table");

  return within(table)
    .getAllByRole("row")
    .find((row) => row.textContent?.includes(number));
}

describe("contract registration on /triagem", () => {
  it("lets a manager save the proposal and moves the focus to the confirmation", async () => {
    handleSession("MANAGER");
    const { registrations } = handleServer(created);
    renderAt("/triagem");

    await triageAndSave();

    const heading = await screen.findByRole("heading", {
      name: "Contrato cadastrado",
    });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(registrations).toHaveLength(1);
    expect(registrations[0]!.credentials).toBe("include");
  });

  it("requests the contracts list again and shows the new contract", async () => {
    handleSession("MANAGER");
    const { listRequests } = handleServer(created);
    const router = renderAt("/contratos");
    await screen.findByRole("table");
    expect(await findContractRow("CF-2025-019")).toBeUndefined();
    expect(listRequests).toHaveLength(1);

    await act(() => router.navigate("/triagem"));
    const actor = await triageAndSave();
    await screen.findByRole("heading", { name: "Contrato cadastrado" });
    await actor.click(
      screen.getByRole("link", { name: "Ver em Contratos e avisos" }),
    );

    await waitFor(() => expect(listRequests).toHaveLength(2));
    await waitFor(async () =>
      expect(await findContractRow("CF-2025-019")).toHaveTextContent(
        "Avisar até 24/11/2026",
      ),
    );
    expect(router.state.location.pathname).toBe("/contratos");
  });

  it.each([
    [
      "a 409",
      () => HttpResponse.json({ status: 409 }, { status: 409 }),
      /Já existe um contrato com este número/,
    ],
    [
      "no answer",
      () => HttpResponse.error(),
      /Não foi possível conectar ao servidor/,
    ],
  ])("requests the list again after %s", async (_, register, message) => {
    handleSession("MANAGER");
    const { listRequests } = handleServer(register);
    const router = renderAt("/contratos");
    await screen.findByRole("table");

    await act(() => router.navigate("/triagem"));
    await triageAndSave();
    await screen.findByText(message);
    await act(() => router.navigate("/contratos"));

    await waitFor(() => expect(listRequests).toHaveLength(2));
  });

  it("requests the list again after a 201 outside the contract", async () => {
    handleSession("MANAGER");
    const { listRequests } = handleServer(() =>
      HttpResponse.json({ ...registeredIpojuca, number: 19 }, { status: 201 }),
    );
    const router = renderAt("/contratos");
    await screen.findByRole("table");

    await act(() => router.navigate("/triagem"));
    await triageAndSave();
    await screen.findByText(/A resposta veio incompleta/i);
    await act(() => router.navigate("/contratos"));

    await waitFor(() => expect(listRequests).toHaveLength(2));
  });

  it("goes to sign-in when the save finds the session ended", async () => {
    const { session } = handleSession("MANAGER");
    handleServer(() => {
      session.active = false;

      return unauthorized();
    });
    const router = renderAt("/triagem");

    await triageAndSave();

    await expectSignedOut(router);
  });

  it("checks the session again when the save answers 403", async () => {
    const { identityRequests } = handleSession("MANAGER");
    handleServer(() =>
      HttpResponse.json({ title: "Forbidden", status: 403 }, { status: 403 }),
    );
    renderAt("/triagem");
    const actor = await triage();
    const before = identityRequests.length;

    await actor.click(screen.getByRole("button", { name: "Salvar contrato" }));

    await screen.findByText(
      "Seu perfil não tem permissão para cadastrar contratos.",
    );
    await waitFor(() =>
      expect(identityRequests.length).toBeGreaterThan(before),
    );
  });
});
