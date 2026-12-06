import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { TriageScreen } from "../components/triage-screen";
import { contractProposals } from "./contract-fixtures";
import { customer, triageResult } from "./fixtures";

const TRIAGE_URL = apiUrl("api/v1/triage");
const LIMIT = 10_485_760;
const NOT_PDF = "Escolha um arquivo PDF.";
const TOO_LARGE = "O arquivo excede o limite de 10 MiB.";
const SERVER_FAILURE =
  "O servidor não conseguiu responder corretamente. Tente novamente em instantes.";
const CONNECTION_FAILURE =
  "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";

function file(name = "order.pdf", type = "application/pdf", size = 8) {
  return new File([new Uint8Array(size)], name, { type });
}

function renderScreen(fetch?: typeof globalThis.fetch) {
  const onUnauthorized = vi.fn();
  const view = render(
    <TestProviders>
      <TriageScreen
        apiClient={createTestApiClient(fetch ? { fetch } : {})}
        onUnauthorized={onUnauthorized}
      />
    </TestProviders>,
  );

  return { ...view, onUnauthorized };
}

function fileInput() {
  return document.querySelector<HTMLInputElement>('input[type="file"]')!;
}

function sendButton() {
  return screen.getByRole("button");
}

// The input's `accept` hint must not hide the refusal from the test.
const actor = () => userEvent.setup({ applyAccept: false });

async function choose(chosen = file()) {
  await actor().upload(fileInput(), chosen);
}

async function send() {
  await actor().click(sendButton());
}

async function chooseAndSend(chosen = file()) {
  await choose(chosen);
  await send();
}

// Answers each request with the next response; the last one repeats.
function stubTriage(...responses: (() => Response | Promise<Response>)[]) {
  const requests: Request[] = [];

  server.use(
    http.post(TRIAGE_URL, ({ request }) => {
      requests.push(request.clone());

      return responses[Math.min(requests.length, responses.length) - 1]!();
    }),
  );

  return requests;
}

const answer = (overrides: Record<string, unknown> = {}) => {
  return () => HttpResponse.json({ ...triageResult, ...overrides });
};

const failure = (status: number) => () =>
  HttpResponse.json(
    { title: "SERVER TITLE", detail: "SERVER DETAIL", status },
    { status },
  );

async function showResult(overrides: Record<string, unknown> = {}) {
  stubTriage(answer(overrides));
  const view = renderScreen();
  await chooseAndSend();
  await screen.findByText(triageResult.reason);

  return view;
}

async function expectAlert(message: string) {
  expect(
    (await screen.findByText(message)).closest('[role="alert"]'),
  ).not.toBeNull();
}

function expectInOrder(parts: string[]) {
  const text = document.body.textContent ?? "";
  const positions = parts.map((part) => text.indexOf(part));

  expect(positions).not.toContain(-1);
  expect(positions).toEqual([...positions].sort((a, b) => a - b));
}

function pendingFetch() {
  const response = Promise.withResolvers<Response>();
  const fetch = vi.fn<typeof globalThis.fetch>(
    (_, init) =>
      new Promise<Response>((resolve, reject) => {
        void response.promise.then(resolve);
        init?.signal?.addEventListener("abort", () =>
          reject(init.signal?.reason as Error),
        );
      }),
  );

  return { fetch, respond: response.resolve };
}

function isAnnouncingProgress() {
  return screen
    .queryAllByRole("status")
    .some(
      ({ textContent }) =>
        /analis/i.test(textContent ?? "") && /minuto/i.test(textContent ?? ""),
    );
}

describe("TriageScreen before sending", () => {
  it("shows the heading, a named file choice and a named send action", () => {
    renderScreen();

    expect(
      screen.getByRole("heading", { level: 1, name: "Triagem de documentos" }),
    ).toBeInTheDocument();
    expect(fileInput()).toHaveAccessibleName();
    expect(fileInput()).not.toHaveAttribute("multiple");
    expect(sendButton()).toHaveAccessibleName();
  });

  it.each([
    ["a PNG image", () => file("photo.png", "image/png"), NOT_PDF],
    [
      "a PDF over the limit",
      () => file("order.pdf", "application/pdf", LIMIT + 1),
      TOO_LARGE,
    ],
    [
      "a large file that is not a PDF",
      () => file("photo.png", "image/png", LIMIT + 1),
      NOT_PDF,
    ],
  ])("refuses %s without a request", async (_, build, message) => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    renderScreen(fetch);

    await choose(build());
    await actor().click(sendButton());

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("makes no request while no file is chosen", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    renderScreen(fetch);

    await send();

    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ["a PDF", () => file()],
    ["a PDF of exactly 10485760 bytes", () => file("a.pdf", "", LIMIT)],
    ["ORDER.PDF without a type", () => file("ORDER.PDF", "")],
  ])("sends %s as the only part, named file", async (_, build) => {
    const { fetch } = pendingFetch();
    renderScreen(fetch);
    const chosen = build();

    await chooseAndSend(chosen);

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0]!;
    expect(String(url)).toBe(TRIAGE_URL);
    expect(init?.method).toBe("POST");
    const body = init?.body as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect([...body.keys()]).toEqual(["file"]);
    expect(body.get("file")).toBe(chosen);
  });
});

describe("TriageScreen while the answer is pending", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("announces the progress and does not send a second request", async () => {
    const { fetch } = pendingFetch();
    renderScreen(fetch);

    await chooseAndSend();

    expect(isAnnouncingProgress()).toBe(true);
    expect(sendButton()).toBeDisabled();
    await send();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  async function sendWithFrozenTime() {
    vi.useFakeTimers();
    const pending = pendingFetch();
    renderScreen(pending.fetch);
    fireEvent.change(fileInput(), { target: { files: [file()] } });
    fireEvent.click(sendButton());
    await advance(0);

    return pending;
  }

  const advance = (ms: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });

  it("shows an answer that arrives after 60 seconds", async () => {
    const { respond } = await sendWithFrozenTime();

    await advance(60_000);
    expect(screen.queryByText(CONNECTION_FAILURE)).toBeNull();
    respond(Response.json(triageResult));
    await advance(100);

    expect(screen.getByText(triageResult.reason)).toBeInTheDocument();
    expect(isAnnouncingProgress()).toBe(false);
  });

  it("fails after 70 seconds without repeating the request", async () => {
    const { fetch } = await sendWithFrozenTime();

    await advance(70_100);
    expect(screen.getByText(CONNECTION_FAILURE)).toBeInTheDocument();
    await advance(120_000);

    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("TriageScreen result", () => {
  it.each([
    ["order", "Pedido", null],
    ["contract", "Contrato", contractProposals.ipojuca],
    ["other", "Outro documento", null],
  ])(
    "shows %s as %s with the reason",
    async (classification, label, contractProposal) => {
      await showResult({ classification, contractProposal });

      expect(screen.getByText(label)).toBeInTheDocument();
      expect(screen.getByText(triageResult.reason)).toBeInTheDocument();
    },
  );

  it("says that the result is a proposal and that nothing was saved", async () => {
    await showResult();

    expect(document.body).toHaveTextContent(/proposta/i);
    expect(document.body).toHaveTextContent(/salv/i);
  });

  it("shows the confirmed customer with the CNPJ formatted", async () => {
    await showResult();

    expect(document.body).toHaveTextContent(/confirmado/i);
    expect(document.body).toHaveTextContent("Example Customer 1");
    expect(document.body).toHaveTextContent("C-001");
    expect(document.body).toHaveTextContent("12.345.678/0001-95");
  });

  it("offers every option in order when a person must choose", async () => {
    await showResult({
      customer: {
        outcome: "needs_choice",
        match: null,
        options: [customer(3), customer(1), customer(2)],
      },
    });

    expect(document.body).toHaveTextContent(/escolh/i);
    expect(document.body).not.toHaveTextContent(/confirmado/i);
    expectInOrder([
      "Example Customer 3",
      "Example Customer 1",
      "Example Customer 2",
    ]);
    for (const code of ["C-001", "C-002", "C-003"]) {
      expect(document.body).toHaveTextContent(code);
    }
  });

  it("says that no customer was found and lists none", async () => {
    await showResult({
      customer: { outcome: "not_found", match: null, options: [] },
    });

    expect(screen.getByText("Cliente não encontrado.")).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("Example Customer");
  });

  it("shows a CNPJ that is not 14 digits as received", async () => {
    await showResult({
      customer: {
        outcome: "confirmed",
        match: { ...customer(1), cnpj: "1234" },
        options: [],
      },
    });

    expect(document.body).toHaveTextContent("1234");
  });

  it("lists the notes and the labelled steps in order", async () => {
    await showResult({ notes: ["First note.", "Second note."] });

    expectInOrder(["First note.", "Second note."]);
    expectInOrder([
      "Leitura",
      "Read the document.",
      "Consulta",
      "Searched the customer by CNPJ.",
      "Conclusão",
      "Classified as an order.",
    ]);
  });

  it("says when there are no notes", async () => {
    await showResult({ notes: [] });

    expect(screen.getByText("Nenhuma observação.")).toBeInTheDocument();
  });

  it("shows markup and links in received text literally", async () => {
    const markup = '<img src="x" alt="y"> https://example.com';
    await showResult({
      reason: triageResult.reason,
      notes: [markup],
    });

    expect(screen.getByText(markup)).toBeInTheDocument();
    expect(document.querySelector("img, a")).toBeNull();
  });
});

describe("TriageScreen failures", () => {
  it.each([
    [
      400,
      "Não foi possível enviar o arquivo. Escolha um único PDF e tente novamente.",
    ],
    [401, "Sua sessão terminou. Entre novamente."],
    [403, "Seu perfil não tem permissão para fazer a triagem."],
    [413, TOO_LARGE],
    [422, "Não foi possível ler este arquivo"],
    [429, SERVER_FAILURE],
    [500, SERVER_FAILURE],
    [502, "Não foi possível concluir a triagem. Tente novamente."],
    [503, "A triagem não está disponível neste ambiente."],
    [504, "A triagem demorou além do limite. Tente novamente."],
  ])(
    "announces the message for %i and hides the server text",
    async (status, message) => {
      stubTriage(failure(status));
      renderScreen();

      await chooseAndSend();

      await expectAlert(message);
      expect(document.body).not.toHaveTextContent("SERVER");
    },
  );

  it.each([
    ["an answer outside the contract", answer({ reason: "" }), SERVER_FAILURE],
    ["no connection", () => HttpResponse.error(), CONNECTION_FAILURE],
  ])("announces the general message for %s", async (_, respond, message) => {
    stubTriage(respond);
    renderScreen();

    await chooseAndSend();

    await expectAlert(message);
  });

  it("reports an ended session through onUnauthorized", async () => {
    stubTriage(failure(401));
    const { onUnauthorized } = renderScreen();

    await chooseAndSend();

    await vi.waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
  });

  it("does not report other failures as an ended session", async () => {
    stubTriage(failure(403));
    const { onUnauthorized } = renderScreen();

    await chooseAndSend();
    await expectAlert("Seu perfil não tem permissão para fazer a triagem.");

    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("sends again after a failure and removes the earlier message", async () => {
    const requests = stubTriage(failure(502), answer());
    renderScreen();
    await chooseAndSend();
    await expectAlert("Não foi possível concluir a triagem. Tente novamente.");

    await send();

    expect(await screen.findByText(triageResult.reason)).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(
      "Não foi possível concluir a triagem.",
    );
    expect(requests).toHaveLength(2);
  });
});

describe("TriageScreen result lifetime", () => {
  it("removes the result when another file is chosen", async () => {
    await showResult();

    await choose(file("other.pdf"));

    expect(screen.queryByText(triageResult.reason)).toBeNull();
  });

  it("removes the failure when another file is chosen", async () => {
    stubTriage(failure(502));
    renderScreen();
    await chooseAndSend();
    await expectAlert("Não foi possível concluir a triagem. Tente novamente.");

    await choose(file("other.pdf"));

    expect(document.body).not.toHaveTextContent(
      "Não foi possível concluir a triagem.",
    );
  });

  it("removes the previous result when the file is sent again", async () => {
    stubTriage(answer(), () => new Promise<Response>(() => {}));
    renderScreen();
    await chooseAndSend();
    await screen.findByText(triageResult.reason);

    await send();

    expect(screen.queryByText(triageResult.reason)).toBeNull();
  });

  it("writes nothing to browser storage or the address", async () => {
    const address = window.location.href;

    await showResult();

    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
    expect(window.location.href).toBe(address);
  });
});
