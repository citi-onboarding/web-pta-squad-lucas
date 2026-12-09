import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createTestApiClient } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { TriageScreen } from "../components/triage-screen";
import { triageResult } from "./fixtures";

vi.mock("pdfjs-dist", () => {
  throw new Error("Viewer unavailable");
});

const REGION = "Documento original";
const UNSUPPORTED =
  "Este navegador não consegue mostrar o PDF aqui. Abra o arquivo no seu dispositivo para conferir.";
const LIMIT = 10_485_760;

// jsdom has no object URLs and draws no PDF: these record what reaches them.
const createObjectURL = vi.fn<(blob: Blob) => string>();
const revokeObjectURL = vi.fn<(url: string) => void>();
const stubbed: [object, string, PropertyDescriptor | undefined][] = [];

function stub(target: object, name: string, value: unknown) {
  stubbed.push([target, name, Object.getOwnPropertyDescriptor(target, name)]);
  Object.defineProperty(target, name, { configurable: true, value });
}

beforeEach(() => {
  let created = 0;
  createObjectURL
    .mockReset()
    .mockImplementation(() => `blob:document-${++created}`);
  revokeObjectURL.mockReset();
  stub(URL, "createObjectURL", createObjectURL);
  stub(URL, "revokeObjectURL", revokeObjectURL);
  stub(navigator, "pdfViewerEnabled", true);
});

afterEach(() => {
  for (const [target, name, descriptor] of stubbed.splice(0).reverse()) {
    if (descriptor) {
      Object.defineProperty(target, name, descriptor);
    } else {
      Reflect.deleteProperty(target, name);
    }
  }
});

function file(name = "order.pdf", type = "application/pdf", size = 8) {
  return new File([new Uint8Array(size)], name, { type });
}

const answers = () => Promise.resolve(Response.json(triageResult));
const fails = () => Promise.resolve(new Response(null, { status: 502 }));
const waits = () => new Promise<Response>(() => {});

function renderScreen(
  respond: () => Promise<Response> = answers,
  strict = false,
) {
  const fetch = vi.fn<typeof globalThis.fetch>(respond);
  const tree = (
    <TestProviders>
      <TriageScreen
        onDraftOpened={() => undefined}
        apiClient={createTestApiClient({ fetch })}
        onUnauthorized={vi.fn()}
      />
    </TestProviders>
  );
  const view = render(strict ? <StrictMode>{tree}</StrictMode> : tree);

  return { ...view, fetch };
}

async function choose(chosen = file()) {
  await userEvent
    .setup({ applyAccept: false })
    .upload(
      document.querySelector<HTMLInputElement>('input[type="file"]')!,
      chosen,
    );
}

const send = () =>
  userEvent
    .setup()
    .click(
      screen.getByRole("button", { name: /Enviar para triagem|Reanalisar/ }),
    );

const region = () => screen.getByRole("region", { name: REGION });
const queryRegion = () => screen.queryByRole("region", { name: REGION });
const viewer = () => document.querySelector("iframe");

async function expectShown(url: string) {
  const frame = await within(region()).findByTitle("PDF enviado");
  expect(frame).toHaveAttribute("src", url + "#navpanes=0&view=FitH");
}

describe("document shown beside the result", () => {
  it("shows nothing before a file is chosen", () => {
    renderScreen();

    expect(queryRegion()).toBeNull();
    expect(viewer()).toBeNull();
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it("shows an accepted file with its name before any request", async () => {
    const { fetch } = renderScreen();

    await choose();

    await expectShown("blob:document-1");
    expect(viewer()).toHaveAttribute("title", expect.stringMatching(/\S/));
    expect(viewer()).not.toHaveAttribute("sandbox");
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ["application/pdf", "order.pdf"],
    ["text/html", "page.pdf"],
    ["", "ORDER.PDF"],
  ])(
    "hands a file declaring '%s' to the viewer as application/pdf",
    async (type, name) => {
      renderScreen();

      await choose(file(name, type, 32));

      expect(createObjectURL).toHaveBeenCalledTimes(1);
      const shown = createObjectURL.mock.calls[0]![0];
      expect(shown.type).toBe("application/pdf");
      expect(shown.size).toBe(32);
    },
  );

  it("hides the document while the answer is pending", async () => {
    renderScreen(waits);
    await choose();

    await send();

    expect(
      screen.queryByRole("button", { name: "Enviar para triagem" }),
    ).not.toBeInTheDocument();
    expect(queryRegion()).not.toBeInTheDocument();
  });

  it("puts the analysis picture with the file name in place of the document", async () => {
    renderScreen(waits);
    await choose(file("pedido-longo.pdf"));
    expect(queryRegion()).toBeInTheDocument();

    await send();

    const picture = screen.getByRole("region", {
      name: "Análise do documento",
    });
    expect(within(picture).getByText("pedido-longo.pdf")).toBeInTheDocument();
    expect(queryRegion()).not.toBeInTheDocument();
    expect(viewer()).toBeNull();
  });

  it("brings the document back with the review and after a failure", async () => {
    renderScreen();
    await choose();
    await send();

    await screen.findByText(triageResult.reason);
    await expectShown("blob:document-1");
    expect(
      screen.queryByRole("region", { name: "Análise do documento" }),
    ).not.toBeInTheDocument();
  });

  it("stays with the result, after it in the page", async () => {
    const { fetch } = renderScreen();
    await choose();

    await send();

    const reason = await screen.findByText(triageResult.reason);
    await expectShown("blob:document-1");
    expect(
      reason.compareDocumentPosition(region()) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("stays after a failure", async () => {
    renderScreen(fails);
    await choose();

    await send();

    await screen.findByRole("alert");
    await expectShown("blob:document-1");
  });

  it("keeps the same document when it is sent again", async () => {
    renderScreen();
    await choose();
    await send();
    await screen.findByText(triageResult.reason);

    await send();
    await screen.findByText(triageResult.reason);

    await expectShown("blob:document-1");
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).not.toHaveBeenCalled();
  });
});

describe("refused file", () => {
  it.each([
    ["is not a PDF", () => file("photo.png", "image/png")],
    ["is over the limit", () => file("big.pdf", "application/pdf", LIMIT + 1)],
  ])("is not shown when it %s", async (_, build) => {
    const { fetch } = renderScreen();

    await choose(build());
    await send();

    expect(queryRegion()).toBeNull();
    expect(viewer()).toBeNull();
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("removes and releases the earlier document", async () => {
    renderScreen();
    await choose();

    await choose(file("photo.png", "image/png"));

    expect(queryRegion()).toBeNull();
    expect(viewer()).toBeNull();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:document-1");
  });
});

describe("browser support for showing PDF", () => {
  it("explains instead of showing a viewer, and still sends", async () => {
    stub(navigator, "pdfViewerEnabled", false);
    const { fetch } = renderScreen();

    await choose();

    expect(within(region()).getByText("order.pdf")).toBeInTheDocument();
    expect(await within(region()).findByText(UNSUPPORTED)).toBeInTheDocument();
    expect(viewer()).toBeNull();

    await send();

    expect(await screen.findByText(triageResult.reason)).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("shows the viewer when the browser does not say", async () => {
    stub(navigator, "pdfViewerEnabled", undefined);
    renderScreen();

    await choose();

    await expectShown("blob:document-1");
    expect(screen.queryByText(UNSUPPORTED)).toBeNull();
  });
});

describe("temporary access to the file", () => {
  it("is released when another file replaces it", async () => {
    renderScreen();
    await choose();

    await choose(file("second.pdf"));

    await expectShown("blob:document-2");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:document-1");
    expect(revokeObjectURL).not.toHaveBeenCalledWith("blob:document-2");
  });

  it("is released when the screen is left", async () => {
    const { unmount } = renderScreen();
    await choose();
    expect(revokeObjectURL).not.toHaveBeenCalled();

    unmount();

    expect(revokeObjectURL).toHaveBeenCalledWith("blob:document-1");
  });

  it("is never released while shown, also in strict mode", async () => {
    renderScreen(answers, true);

    await choose();

    const shown = (
      await within(region()).findByTitle("PDF enviado")
    ).getAttribute("src");
    expect(shown).toMatch(/^blob:document-/);
    expect(revokeObjectURL).not.toHaveBeenCalledWith(shown?.split("#")[0]);
  });
});
