import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PdfViewer } from "../components/pdf-viewer";

// PDF.js is an external library: it is replaced at its module boundary by a
// recording double, so the component under test runs for real.
const library = vi.hoisted(() => {
  type Listener = (event: never) => void;

  class EventBus {
    listeners = new Map<string, Listener[]>();
    dispatched: [string, Record<string, unknown>][] = [];

    constructor() {
      state.buses.push(this);
    }

    on(name: string, listener: Listener) {
      this.listeners.set(name, [...(this.listeners.get(name) ?? []), listener]);
    }

    dispatch(name: string, event: Record<string, unknown>) {
      this.dispatched.push([name, event]);
      for (const listener of this.listeners.get(name) ?? []) {
        listener(event as never);
      }
    }
  }

  class PDFViewer {
    options: Record<string, unknown>;
    currentPageNumber = 1;
    currentScaleValue = "auto";
    annotationEditorMode: unknown = undefined;
    undo = vi.fn();
    redo = vi.fn();
    _layerProperties = {
      annotationEditorUIManager: { undo: this.undo, redo: this.redo },
    };
    setDocument = vi.fn();
    previousPage = vi.fn();
    nextPage = vi.fn();

    constructor(options: Record<string, unknown>) {
      this.options = options;
      state.viewers.push(this);
    }
  }

  const state = {
    buses: [] as EventBus[],
    viewers: [] as PDFViewer[],
  };
  const getDocument = vi.fn();
  const workerOptions: { workerSrc?: string } = {};

  return { EventBus, PDFViewer, state, getDocument, workerOptions };
});

vi.mock("pdfjs-dist", () => ({
  getDocument: library.getDocument,
  GlobalWorkerOptions: library.workerOptions,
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

const NOTICE = "As marcações ficam só nesta tela. Nada foi salvo nem enviado.";
const bytes = [37, 80, 68, 70, 45, 49, 46, 52];

function pdfFile() {
  return new File([new Uint8Array(bytes)], "pedido.pdf", {
    type: "application/pdf",
  });
}

function opens(numPages = 3) {
  const destroy = vi.fn();
  library.getDocument.mockReturnValue({
    promise: Promise.resolve({ numPages }),
    destroy,
  });

  return destroy;
}

const fetchSpy = vi.fn<typeof globalThis.fetch>();

beforeEach(() => {
  library.state.buses.length = 0;
  library.state.viewers.length = 0;
  library.getDocument.mockReset();
  delete library.workerOptions.workerSrc;
  fetchSpy.mockReset();
  vi.stubGlobal("fetch", fetchSpy);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function bus() {
  return library.state.buses.at(-1)!;
}

function viewer() {
  return library.state.viewers.at(-1)!;
}

function emit(name: string, event: Record<string, unknown> = {}) {
  act(() => bus().dispatch(name, event));
}

async function renderReady(numPages = 3) {
  opens(numPages);
  const onFailure = vi.fn();
  render(<PdfViewer file={pdfFile()} onFailure={onFailure} />);
  await waitFor(() => expect(viewer().setDocument).toHaveBeenCalled());
  emit("pagesinit");

  const toolbar = screen.getByRole("toolbar", {
    name: "Ferramentas do documento",
  });

  return { onFailure, toolbar, user: userEvent.setup() };
}

describe("PDF.js boundary", () => {
  it("opens the bytes of the chosen file with code evaluation off and no PDF scripting", async () => {
    await renderReady();

    expect(library.getDocument).toHaveBeenCalledTimes(1);
    const [options] = library.getDocument.mock.calls[0] as [
      Record<string, unknown>,
    ];
    expect(options.isEvalSupported).toBe(false);
    expect(Array.from(options.data as Uint8Array)).toEqual(bytes);
    expect(options).not.toHaveProperty("url");
    expect(viewer().options).not.toHaveProperty("scriptingManager");
    expect(library.workerOptions.workerSrc).toBe("/assets/pdf.worker.min.mjs");
  });

  it("reports a document the library cannot open, so the caller falls back", async () => {
    library.getDocument.mockReturnValue({
      promise: Promise.reject(new Error("Invalid PDF structure")),
      destroy: vi.fn(),
    });
    const onFailure = vi.fn();

    render(<PdfViewer file={pdfFile()} onFailure={onFailure} />);

    await waitFor(() => expect(onFailure).toHaveBeenCalledTimes(1));
  });
});

describe("Document viewer tools", () => {
  it("shows the loading text and keeps the tools off until the first page is ready", async () => {
    opens();
    render(<PdfViewer file={pdfFile()} onFailure={vi.fn()} />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Carregando documento…",
    );
    const toolbar = screen.getByRole("toolbar", {
      name: "Ferramentas do documento",
    });
    expect(
      within(toolbar).getByRole("button", { name: "Aumentar zoom" }),
    ).toBeDisabled();

    await waitFor(() => expect(viewer().setDocument).toHaveBeenCalled());
    emit("pagesinit");

    expect(screen.queryByText("Carregando documento…")).not.toBeInTheDocument();
    expect(viewer().currentScaleValue).toBe("page-width");
    expect(
      within(toolbar).getByRole("button", { name: "Aumentar zoom" }),
    ).toBeEnabled();
  });

  it("offers every tool of the toolbar by name", async () => {
    const { toolbar } = await renderReady();

    for (const name of [
      "Página anterior",
      "Próxima página",
      "Diminuir zoom",
      "Aumentar zoom",
      "Buscar no documento",
      "Realçar texto",
      "Desenhar",
      "Adicionar texto",
      "Desfazer marcação",
      "Refazer marcação",
      "Ampliar documento",
    ]) {
      expect(within(toolbar).getByRole("button", { name })).toBeVisible();
    }
    expect(
      within(toolbar).getByRole("textbox", { name: "Página" }),
    ).toHaveValue("1");
    expect(toolbar).toHaveTextContent("/ 3");
  });

  it("goes to a typed page and zooms in, then allows the previous page", async () => {
    const { toolbar, user } = await renderReady();
    const field = within(toolbar).getByRole("textbox", { name: "Página" });

    await user.clear(field);
    await user.type(field, "3{Enter}");
    expect(viewer().currentPageNumber).toBe(3);

    emit("pagechanging", { pageNumber: 3 });
    expect(
      within(toolbar).getByRole("button", { name: "Página anterior" }),
    ).toBeEnabled();
    expect(
      within(toolbar).getByRole("button", { name: "Próxima página" }),
    ).toBeDisabled();

    await user.click(
      within(toolbar).getByRole("button", { name: "Aumentar zoom" }),
    );
    expect(viewer().currentScaleValue).toBe("1.25");
  });

  it("keeps the shown page when the typed page does not exist", async () => {
    const { toolbar, user } = await renderReady();
    const field = within(toolbar).getByRole("textbox", { name: "Página" });

    await user.clear(field);
    await user.type(field, "9{Enter}");

    expect(viewer().currentPageNumber).toBe(1);
    expect(field).toHaveValue("1");
  });

  it("searches, counts the matches, moves to the next one and closes with Escape", async () => {
    const { toolbar, user } = await renderReady();

    await user.click(
      within(toolbar).getByRole("button", { name: "Buscar no documento" }),
    );
    const search = screen.getByRole("searchbox", {
      name: "Buscar no documento",
    });
    await user.type(search, "Pedido");

    expect(bus().dispatched).toContainEqual([
      "find",
      expect.objectContaining({ query: "Pedido", type: "" }),
    ]);

    emit("updatefindmatchescount", { matchesCount: { current: 1, total: 2 } });
    expect(screen.getByText("1 de 2")).toBeVisible();

    const before = bus().dispatched.length;
    await user.click(screen.getByRole("button", { name: "Próximo resultado" }));
    // One click is one step: a second "again" would skip a match.
    expect(bus().dispatched.slice(before)).toHaveLength(1);
    expect(bus().dispatched.at(-1)).toEqual([
      "find",
      expect.objectContaining({
        query: "Pedido",
        type: "again",
        findPrevious: false,
      }),
    ]);

    emit("updatefindmatchescount", { matchesCount: { current: 0, total: 0 } });
    expect(screen.getByText("Sem resultados")).toBeVisible();

    await user.type(search, "{Escape}");
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(bus().dispatched.at(-1)?.[0]).toBe("findbarclose");
  });

  it("closes the search with its close button", async () => {
    const { toolbar, user } = await renderReady();

    await user.click(
      within(toolbar).getByRole("button", { name: "Buscar no documento" }),
    );
    await user.click(screen.getByRole("button", { name: "Fechar busca" }));

    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  });

  it("reports which marking tool is on, keeps marks on screen and sends nothing", async () => {
    const { toolbar, user } = await renderReady();
    const draw = within(toolbar).getByRole("button", { name: "Desenhar" });

    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
    await user.click(draw);

    expect(draw).toHaveAttribute("aria-pressed", "true");
    expect(viewer().annotationEditorMode).toEqual({ mode: 15 });
    expect(screen.getByText(NOTICE)).toBeVisible();

    emit("editingstateschanged", { details: { hasSomethingToUndo: true } });
    const undo = within(toolbar).getByRole("button", {
      name: "Desfazer marcação",
    });
    expect(undo).toBeEnabled();
    await user.click(undo);
    expect(viewer().undo).toHaveBeenCalledTimes(1);

    emit("editingstateschanged", { details: { hasSomethingToRedo: true } });
    const redo = within(toolbar).getByRole("button", {
      name: "Refazer marcação",
    });
    expect(redo).toBeEnabled();
    await user.click(redo);
    expect(viewer().redo).toHaveBeenCalledTimes(1);

    await user.click(draw);
    expect(draw).toHaveAttribute("aria-pressed", "false");
    expect(viewer().annotationEditorMode).toEqual({ mode: 0 });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("keeps the notice while there is a mark to undo, even with the tools off", async () => {
    await renderReady();

    emit("editingstateschanged", { details: { hasSomethingToUndo: true } });

    expect(screen.getByText(NOTICE)).toBeVisible();
  });
});
