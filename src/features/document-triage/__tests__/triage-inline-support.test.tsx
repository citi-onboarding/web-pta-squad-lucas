import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createTestApiClient } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { TriageScreen } from "../components/triage-screen";
import { triageResult } from "./fixtures";

// PDF.js is external: it is replaced at its module boundary by a double that
// works, so the portal's viewer and the screen run for real.
const library = vi.hoisted(() => {
  type Listener = (event: never) => void;

  class EventBus {
    listeners = new Map<string, Listener[]>();

    constructor() {
      state.buses.push(this);
    }

    on(name: string, listener: Listener) {
      this.listeners.set(name, [...(this.listeners.get(name) ?? []), listener]);
    }

    dispatch(name: string, event: Record<string, unknown>) {
      for (const listener of this.listeners.get(name) ?? []) {
        listener(event as never);
      }
    }
  }

  class PDFViewer {
    currentPageNumber = 1;
    currentScaleValue = "auto";
    annotationEditorMode: unknown = undefined;
    setDocument = vi.fn();

    constructor() {
      state.viewers.push(this);
    }
  }

  const state = { buses: [] as EventBus[], viewers: [] as PDFViewer[] };
  const getDocument = vi.fn();

  return { EventBus, PDFViewer, state, getDocument };
});

vi.mock("pdfjs-dist", () => ({
  getDocument: library.getDocument,
  GlobalWorkerOptions: {},
  AnnotationEditorType: { NONE: 0, FREETEXT: 3, HIGHLIGHT: 9, INK: 15 },
}));
vi.mock("pdfjs-dist/web/pdf_viewer.mjs", () => ({
  EventBus: library.EventBus,
  PDFViewer: library.PDFViewer,
  PDFLinkService: class {
    setViewer() {}
    setDocument() {}
  },
  PDFFindController: class {},
}));
vi.mock("pdfjs-dist/build/pdf.worker.min.mjs?url", () => ({
  default: "/assets/pdf.worker.min.mjs",
}));
vi.mock("pdfjs-dist/web/pdf_viewer.css", () => ({}));

const UNSUPPORTED =
  "Este navegador não consegue mostrar o PDF aqui. Abra o arquivo no seu dispositivo para conferir.";

const stubbed: [object, string, PropertyDescriptor | undefined][] = [];

function stub(target: object, name: string, value: unknown) {
  stubbed.push([target, name, Object.getOwnPropertyDescriptor(target, name)]);
  Object.defineProperty(target, name, { configurable: true, value });
}

beforeEach(() => {
  library.state.buses.length = 0;
  library.state.viewers.length = 0;
  library.getDocument.mockReset().mockReturnValue({
    promise: Promise.resolve({ numPages: 2 }),
    destroy: vi.fn(),
  });
  stub(URL, "createObjectURL", () => "blob:document-1");
  stub(URL, "revokeObjectURL", () => {});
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

describe("browser with no inline PDF support and a working viewer", () => {
  it("shows the document in the portal's viewer, with no empty frame, and still sends", async () => {
    stub(navigator, "pdfViewerEnabled", false);
    const fetch = vi.fn<typeof globalThis.fetch>(() =>
      Promise.resolve(Response.json(triageResult)),
    );
    render(
      <TestProviders>
        <TriageScreen
          onDraftOpened={() => undefined}
          apiClient={createTestApiClient({ fetch })}
          onUnauthorized={vi.fn()}
        />
      </TestProviders>,
    );
    const user = userEvent.setup({ applyAccept: false });

    await user.upload(
      document.querySelector<HTMLInputElement>('input[type="file"]')!,
      new File([new Uint8Array(8)], "order.pdf", { type: "application/pdf" }),
    );

    const region = screen.getByRole("region", { name: "Documento original" });
    await waitFor(() =>
      expect(library.state.viewers.at(-1)?.setDocument).toHaveBeenCalled(),
    );
    act(() => library.state.buses.at(-1)!.dispatch("pagesinit", {}));
    expect(
      within(region).getByRole("toolbar", { name: "Ferramentas do documento" }),
    ).toBeInTheDocument();
    expect(within(region).getByText("order.pdf")).toBeInTheDocument();
    expect(within(region).queryByText(UNSUPPORTED)).not.toBeInTheDocument();
    expect(region.querySelector("iframe")).toBeNull();
    expect(
      within(region).queryByRole("link", { name: "Abrir em nova aba" }),
    ).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: "Enviar para triagem" }),
    );

    expect(await screen.findByText(triageResult.reason)).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
