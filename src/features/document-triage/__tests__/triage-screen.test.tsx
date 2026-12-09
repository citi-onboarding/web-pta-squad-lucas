import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
        onDraftOpened={() => undefined}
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
  return screen.getByRole("button", { name: /Enviar para triagem|Reanalisar/ });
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
    expect(
      screen.queryByRole("button", { name: /Enviar para triagem|Reanalisar/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Analisando documento")).toBeVisible();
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
    expect(screen.getByText(markup).querySelector("img, a")).toBeNull();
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

// jsdom has no object URLs, view transitions or media queries: these record
// what reaches them.
const stubbed: [object, string, PropertyDescriptor | undefined][] = [];

function stub(target: object, name: string, value: unknown) {
  stubbed.push([target, name, Object.getOwnPropertyDescriptor(target, name)]);
  Object.defineProperty(target, name, { configurable: true, value });
}

function stubBrowser() {
  beforeEach(() => {
    stub(URL, "createObjectURL", () => "blob:document-1");
    stub(URL, "revokeObjectURL", () => {});
    stub(navigator, "pdfViewerEnabled", true);
  });
  afterEach(() => {
    vi.useRealTimers();
    for (const [target, name, descriptor] of stubbed.splice(0).reverse()) {
      if (descriptor) Object.defineProperty(target, name, descriptor);
      else Reflect.deleteProperty(target, name);
    }
  });
}

function stubReducedMotion(reduced: boolean) {
  stub(window, "matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

function stubViewTransition() {
  const start = vi.fn((update: () => void) => {
    update();
    return {};
  });
  stub(document, "startViewTransition", start);

  return start;
}

const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

// Sends a file under fake timers and leaves the answer to the test.
async function sendFrozen() {
  vi.useFakeTimers();
  const pending = pendingFetch();
  renderScreen(pending.fetch);
  fireEvent.change(fileInput(), { target: { files: [file()] } });
  fireEvent.click(sendButton());
  await advance(0);

  return pending;
}

const analysis = () =>
  screen.getByRole("region", { name: "Análise do documento" });
const proposal = () =>
  screen.queryByRole("region", { name: "Proposta de triagem" });

describe("TriageScreen analysis in progress", () => {
  stubBrowser();

  it("shows the empty modules and no way to send or choose", async () => {
    const { fetch } = pendingFetch();
    renderScreen(fetch);

    await chooseAndSend(file("pedido.pdf"));

    const picture = within(analysis());
    expect(picture.getByText("Analisando documento")).toBeInTheDocument();
    expect(
      picture.getByText("Isso pode levar cerca de um minuto."),
    ).toBeInTheDocument();
    expect(picture.getByText("pedido.pdf")).toBeInTheDocument();
    for (const label of ["Tipo de documento", "Cliente", "Pontos de atenção"]) {
      const module = picture.getByText(label).closest(".tp-module")!;
      expect(module).toHaveAttribute("data-filled", "false");
      expect(module.querySelector(".tp-value")).toHaveTextContent(/^$/);
    }
    expect(fileInput()).not.toBeVisible();
    expect(
      screen.queryByRole("button", { name: /Enviar para triagem|Reanalisar/ }),
    ).not.toBeInTheDocument();
  });

  it("fills the modules when the answer arrives and opens the review 700 ms later", async () => {
    const transition = stubViewTransition();
    const { respond } = await sendFrozen();

    respond(
      Response.json({
        ...triageResult,
        notes: ["First note.", "Second note."],
      }),
    );
    await advance(100);

    const picture = within(analysis());
    expect(picture.getByText("Pedido")).toBeInTheDocument();
    expect(picture.getByText("Example Customer 1")).toBeInTheDocument();
    expect(picture.getByText("2 pontos de atenção")).toBeInTheDocument();
    expect(picture.getByText("Documento analisado")).toBeInTheDocument();
    expect(
      picture.getByText("Proposta pronta para conferência"),
    ).toBeInTheDocument();
    expect(proposal()).toBeNull();

    await advance(598);
    expect(proposal()).toBeNull();
    await advance(2);

    expect(proposal()).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Análise do documento" }),
    ).not.toBeInTheDocument();
    expect(transition).toHaveBeenCalledTimes(1);
  });

  it("summarizes a choice and a missing customer in the modules", async () => {
    stubViewTransition();
    const { respond } = await sendFrozen();

    respond(
      Response.json({
        ...triageResult,
        notes: [],
        customer: {
          outcome: "needs_choice",
          match: null,
          options: [customer(1), customer(2), customer(3)],
        },
      }),
    );
    await advance(100);

    const picture = within(analysis());
    expect(picture.getByText("3 clientes possíveis")).toBeInTheDocument();
    expect(picture.getByText("Nenhuma observação")).toBeInTheDocument();
  });

  it("opens the review at once with reduced motion", async () => {
    stubReducedMotion(true);
    const transition = stubViewTransition();
    const { respond } = await sendFrozen();

    respond(Response.json(triageResult));
    await advance(50);

    expect(proposal()).toBeInTheDocument();
    expect(transition).not.toHaveBeenCalled();
  });

  it("opens the review at once in a browser without view transitions", async () => {
    stubReducedMotion(false);
    const { respond } = await sendFrozen();

    respond(Response.json(triageResult));
    await advance(50);

    expect(proposal()).toBeInTheDocument();
  });

  it("returns to the file choice with the document and the failure", async () => {
    stubTriage(failure(502));
    renderScreen();

    await chooseAndSend(file("pedido.pdf"));

    await expectAlert("Não foi possível concluir a triagem. Tente novamente.");
    expect(
      screen.queryByRole("region", { name: "Análise do documento" }),
    ).not.toBeInTheDocument();
    expect(fileInput()).toBeVisible();
    expect(
      screen.getByRole("region", { name: "Documento original" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("pedido.pdf", { selector: "[title]" }),
    ).toBeVisible();
  });
});

describe("TriageScreen review workspace", () => {
  stubBrowser();

  function bar() {
    return within(fileInput().closest("form")!);
  }

  it("shows the file, its state and the actions in the bar", async () => {
    await showResult();

    expect(bar().getByText("order.pdf")).toBeInTheDocument();
    expect(bar().getByText("Proposta pronta para conferência")).toBeVisible();
    const link = bar().getByRole("link", { name: "Abrir em nova aba" });
    expect(link).toHaveAttribute("href", "blob:document-1");
    expect(link).toHaveAttribute("target", "_blank");
    expect(bar().getByText("Trocar")).toBeInTheDocument();
    expect(bar().getByRole("button", { name: "Reanalisar" })).toBeEnabled();
    expect(
      screen.getByRole("region", { name: "Documento original" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Proposta de triagem" }),
    ).toBeInTheDocument();
  });

  it("does not offer to open in a new tab when the browser cannot show PDFs", async () => {
    stub(navigator, "pdfViewerEnabled", false);
    await showResult();

    expect(bar().getByText("Proposta pronta para conferência")).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "Abrir em nova aba" }),
    ).not.toBeInTheDocument();
    expect(bar().getByText("Trocar")).toBeInTheDocument();
  });
});

describe("TriageScreen classification proposal", () => {
  stubBrowser();

  it("says that the order is a proposal to check and that nothing was saved", async () => {
    await showResult();

    expect(
      screen.getByText(
        "Esta é uma proposta para você conferir. Nada foi salvo.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Pedido")).toBeInTheDocument();
  });

  it("keeps the reason closed until it is opened", async () => {
    await showResult();
    const summary = screen.getByText("Justificativa");
    const details = summary.closest("details")!;

    expect(details).not.toHaveAttribute("open");
    expect(screen.getByText(triageResult.reason)).not.toBeVisible();

    await actor().click(summary);

    expect(details).toHaveAttribute("open");
    expect(screen.getByText(triageResult.reason)).toBeVisible();
  });

  it("is a native disclosure that Tab reaches", async () => {
    await showResult();
    const summary = screen.getByText("Justificativa");

    // Enter and Space on a focused summary are the browser's own behavior.
    for (
      let turn = 0;
      turn < 12 && document.activeElement !== summary;
      turn++
    ) {
      await actor().tab();
    }

    expect(summary).toHaveFocus();
    expect(summary.tagName).toBe("SUMMARY");
    expect(summary.parentElement?.tagName).toBe("DETAILS");
  });

  it("keeps the step by step closed by default", async () => {
    await showResult();

    expect(
      screen.getByText("Passo a passo").closest("details"),
    ).not.toHaveAttribute("open");
  });
});

describe("TriageScreen customer outcome wording", () => {
  stubBrowser();

  it("shows the confirmed customer and the automatic match footer", async () => {
    await showResult();

    expect(
      screen.getByText("Correspondência automática · confirmado pelo CNPJ"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Cliente confirmado pelo CNPJ:"),
    ).toBeInTheDocument();
    expect(screen.getByText("Example Customer 1")).toBeInTheDocument();
    expect(
      screen.getByText("código C-001 · CNPJ 12.345.678/0001-95"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Cliente: correspondência automática. Nada foi salvo."),
    ).toBeInTheDocument();
  });

  it("asks a person to choose and ends waiting for the choice", async () => {
    await showResult({
      customer: {
        outcome: "needs_choice",
        match: null,
        options: [customer(1), customer(2), customer(3)],
      },
    });

    expect(
      screen.getByText(
        "Conferência necessária · sem correspondência automática",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Uma pessoa deve escolher o cliente entre as opções:"),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).not.toBeChecked();
    }
    expect(
      screen.getByText("Cliente: aguardando escolha. Nada foi salvo."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/confirmado pelo CNPJ/)).not.toBeInTheDocument();
  });

  it("ends with a manual selection after a choice", async () => {
    await showResult({
      customer: {
        outcome: "needs_choice",
        match: null,
        options: [customer(1), customer(2)],
      },
    });

    await actor().click(screen.getAllByRole("radio")[1]!);

    expect(
      screen.getByText("Cliente: seleção manual. Nada foi salvo."),
    ).toBeInTheDocument();
  });

  it("says that no customer matched", async () => {
    await showResult({
      customer: { outcome: "not_found", match: null, options: [] },
    });

    expect(screen.getAllByText("Sem correspondência").length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getByText("Cliente: sem correspondência. Nada foi salvo."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /salvar|confirmar/i }),
    ).not.toBeInTheDocument();
  });
});
