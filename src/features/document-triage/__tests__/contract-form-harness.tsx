import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { expect, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { TriageScreen } from "../components/triage-screen";
import type { ContractProposal } from "../types/contract-proposal";
import { contractProposals, contractResult } from "./contract-fixtures";

// Shared by the screen tests of the manager's contract form.

export const TRIAGE_URL = apiUrl("api/v1/triage");
export const CONTRACTS_URL = apiUrl("api/v1/contracts");
export const CUSTOMERS_URL = apiUrl("api/v1/customers");
export const MANAGER = { id: "manager-1", role: "MANAGER" } as const;

export type Responder = () => Response | Promise<Response>;

export function withProposed(
  overrides: Partial<ContractProposal["proposed"]>,
  proposal: ContractProposal = contractProposals.ipojuca,
): ContractProposal {
  return { ...proposal, proposed: { ...proposal.proposed, ...overrides } };
}

// Every request the screen makes, whatever its handler.
export function recordRequests() {
  const requests: string[] = [];
  server.events.on("request:start", ({ request }) => {
    requests.push(`${request.method} ${new URL(request.url).pathname}`);
  });

  return requests;
}

// Answers each registration with the next response; the last one repeats.
export function stubRegistration(...responses: Responder[]) {
  const requests: Request[] = [];

  server.use(
    http.post(CONTRACTS_URL, ({ request }) => {
      requests.push(request.clone());

      return responses[Math.min(requests.length, responses.length) - 1]!();
    }),
  );

  return requests;
}

export function stubSearch(...responses: Responder[]) {
  const requests: Request[] = [];

  server.use(
    http.get(CUSTOMERS_URL, ({ request }) => {
      requests.push(request.clone());

      return responses[Math.min(requests.length, responses.length) - 1]!();
    }),
  );

  return requests;
}

export function problem(status: number, extra: Record<string, unknown> = {}) {
  return () =>
    HttpResponse.json(
      { title: "SERVER TITLE", detail: "SERVER DETAIL", status, ...extra },
      { status },
    );
}

export async function showContractForm(
  proposal: ContractProposal = contractProposals.ipojuca,
) {
  server.use(
    http.post(TRIAGE_URL, () => HttpResponse.json(contractResult(proposal))),
  );
  const onUnauthorized = vi.fn();
  const onContractRegistered = vi.fn();
  const view = render(
    <TestProviders>
      <MemoryRouter>
        <TriageScreen
          onDraftOpened={vi.fn()}
          apiClient={createTestApiClient()}
          canRegisterContracts
          onContractRegistered={onContractRegistered}
          onUnauthorized={onUnauthorized}
          reader={MANAGER}
        />
      </MemoryRouter>
    </TestProviders>,
  );
  const actor = userEvent.setup();
  await actor.upload(
    document.querySelector<HTMLInputElement>('input[type="file"]')!,
    new File(["%PDF-1.7 test"], "contrato.pdf", { type: "application/pdf" }),
  );
  await actor.click(
    screen.getByRole("button", { name: "Enviar para triagem" }),
  );
  await screen.findByRole("button", { name: "Salvar contrato" });

  return { ...view, actor, onUnauthorized, onContractRegistered };
}

export const fields = {
  number: () => screen.getByRole("textbox", { name: "Número do contrato" }),
  customer: () => screen.getByRole("group", { name: "Cliente" }),
  search: () =>
    screen.getByRole("searchbox", {
      name: "Buscar cliente por nome, código ou CNPJ",
    }),
  startDate: () => screen.getByRole("textbox", { name: "Início da vigência" }),
  endDate: () => screen.getByRole("textbox", { name: "Fim da vigência" }),
  noticeDays: () =>
    screen.getByRole("textbox", { name: "Aviso prévio (dias)" }),
  autoRenew: () =>
    screen.getByRole("checkbox", { name: "Renovação automática" }),
  hasAmendment: () =>
    screen.getByRole("checkbox", { name: "Contrato com termo aditivo" }),
  paymentTerms: () =>
    screen.getByRole("textbox", { name: "Condições de pagamento" }),
  minVolume: () =>
    screen.getByRole("textbox", { name: "Volume mínimo mensal (R$)" }),
  save: () => screen.getByRole("button", { name: "Salvar contrato" }),
};

export async function retype(
  actor: ReturnType<typeof userEvent.setup>,
  input: HTMLElement,
  text: string,
) {
  await actor.clear(input);
  if (text) {
    await actor.type(input, text);
  }
}

// The read-only value of a term, such as "Data limite de aviso".
export function shownValue(label: string) {
  const term = screen
    .getAllByRole("term")
    .find((candidate) => candidate.textContent === label);
  expect(term, `the value "${label}"`).toBeDefined();

  return term!.nextElementSibling?.textContent;
}

// The region that announces the chosen customer.
export function chosenCustomer() {
  return screen.queryByText("Cliente escolhido")?.closest('[role="status"]');
}

export async function expectAlert(message: string) {
  expect(
    (await screen.findByText(message)).closest('[role="alert"]'),
  ).not.toBeNull();
}
