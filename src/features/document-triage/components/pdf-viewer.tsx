import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

// Loaded only on this page: the library and its worker are large.
type PdfJs = typeof import("pdfjs-dist");
type ViewerLib = typeof import("pdfjs-dist/web/pdf_viewer.mjs");
type Viewer = InstanceType<ViewerLib["PDFViewer"]>;
type EventBus = InstanceType<ViewerLib["EventBus"]>;

type EditorState = {
  canUndo: boolean;
  canRedo: boolean;
};

type Tool = "none" | "highlight" | "ink" | "text";

const ZOOM_STEPS = [0.25, 0.4, 0.5, 0.75, 1, 1.25, 1.5, 2, 3];

const toolbarButton =
  "text-brand-navy hover:bg-surface-hover focus-visible:outline-brand-navy aria-pressed:bg-surface-selected inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-md px-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent motion-reduce:transition-none motion-reduce:active:scale-100";

function Icon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.75"
      viewBox="0 0 24 24"
    >
      <path d={path} />
    </svg>
  );
}

const icons = {
  up: "m18 15-6-6-6 6",
  down: "m6 9 6 6 6-6",
  minus: "M5 12h14",
  plus: "M5 12h14M12 5v14",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.300-4.300",
  close: "M18 6 6 18M6 6l12 12",
  highlight:
    "m9 11-6 6v3h9l3-3M22 12l-4.600 4.600a2 2 0 0 1-2.800 0l-5.200-5.200a2 2 0 0 1 0-2.800L14 4",
  pen: "M12 20h9M16.500 3.500a2.100 2.100 0 0 1 3 3L7 19l-4 1 1-4Z",
  text: "M4 7V4h16v3M9 20h6M12 4v16",
  undo: "m12 19-7-7 7-7M19 12H5",
  redo: "m12 5 7 7-7 7M5 12h14",
  expand:
    "M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3",
} as const;

function Divider() {
  return (
    <span aria-hidden="true" className="bg-border-default mx-1 h-5 w-px" />
  );
}

type PdfViewerProps = {
  file: File;
  // The viewer could not show this file; the caller falls back to the native one.
  onFailure: () => void;
};

export function PdfViewer({ file, onFailure }: PdfViewerProps) {
  const wrapper = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const viewerElement = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const busRef = useRef<EventBus | null>(null);
  const libRef = useRef<{ pdf: PdfJs } | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);

  const [status, setStatus] = useState<"loading" | "ready">("loading");
  const [pageCount, setPageCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageText, setPageText] = useState("1");
  const [scale, setScale] = useState(1);
  const [tool, setTool] = useState<Tool>("none");
  const [editor, setEditor] = useState<EditorState>({
    canUndo: false,
    canRedo: false,
  });
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<{ current: number; total: number }>();
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let destroy = () => {};

    async function start() {
      const [pdf, worker] = await Promise.all([
        import("pdfjs-dist"),
        import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
        import("pdfjs-dist/web/pdf_viewer.css"),
      ]);
      // The viewer module reads the library from a global, as its own app does.
      (globalThis as { pdfjsLib?: unknown }).pdfjsLib = pdf;
      const lib = await import("pdfjs-dist/web/pdf_viewer.mjs");
      pdf.GlobalWorkerOptions.workerSrc = worker.default;

      if (cancelled || !container.current || !viewerElement.current) {
        return;
      }

      const eventBus = new lib.EventBus();
      const linkService = new lib.PDFLinkService({ eventBus });
      const findController = new lib.PDFFindController({
        eventBus,
        linkService,
      });
      const viewer = new lib.PDFViewer({
        container: container.current,
        viewer: viewerElement.current,
        eventBus,
        linkService,
        findController,
        // No dark frame around the pages; a hairline outline is drawn instead.
        removePageBorders: true,
        annotationEditorMode: pdf.AnnotationEditorType.NONE,
        // The text layer lets the person select and search the text.
        textLayerMode: 1,
      });
      linkService.setViewer(viewer);
      viewerRef.current = viewer;
      busRef.current = eventBus;
      libRef.current = { pdf };

      eventBus.on("pagesinit", () => {
        viewer.currentScaleValue = "page-width";
        setStatus("ready");
      });
      eventBus.on("pagechanging", (event: { pageNumber: number }) => {
        setPage(event.pageNumber);
        setPageText(String(event.pageNumber));
      });
      eventBus.on("scalechanging", (event: { scale: number }) => {
        setScale(event.scale);
      });
      eventBus.on(
        "editingstateschanged",
        (event: {
          details: {
            hasSomethingToUndo?: boolean;
            hasSomethingToRedo?: boolean;
          };
        }) => {
          setEditor({
            canUndo: Boolean(event.details.hasSomethingToUndo),
            canRedo: Boolean(event.details.hasSomethingToRedo),
          });
        },
      );
      eventBus.on(
        "updatefindmatchescount",
        (event: { matchesCount: { current: number; total: number } }) => {
          setMatches(event.matchesCount);
        },
      );
      eventBus.on(
        "updatefindcontrolstate",
        (event: { matchesCount: { current: number; total: number } }) => {
          setMatches(event.matchesCount);
        },
      );

      const documentOptions = {
        data: new Uint8Array(await file.arrayBuffer()),
        isEvalSupported: false,
      };
      const task = pdf.getDocument(documentOptions);

      try {
        const document = await task.promise;

        if (cancelled) {
          void task.destroy();

          return;
        }

        setPageCount(document.numPages);
        viewer.setDocument(document);
        linkService.setDocument(document, null);
      } catch {
        if (!cancelled) {
          onFailure();
        }
      }

      destroy = () => {
        viewer.setDocument(null);
        void task.destroy();
        viewerRef.current = null;
        busRef.current = null;
      };
    }

    start().catch(() => {
      if (!cancelled) {
        onFailure();
      }
    });

    return () => {
      cancelled = true;
      destroy();
    };
    // A new file is a new viewer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  useEffect(() => {
    const onChange = () => setIsExpanded(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);

    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const viewer = () => viewerRef.current;

  function goToPage(value: string) {
    const number = Number(value);
    const current = viewer();

    if (
      current &&
      Number.isInteger(number) &&
      number >= 1 &&
      number <= pageCount
    ) {
      current.currentPageNumber = number;
    } else {
      setPageText(String(page));
    }
  }

  function zoomBy(direction: 1 | -1) {
    const current = viewer();

    if (!current) return;

    const next =
      direction === 1
        ? ZOOM_STEPS.find((step) => step > scale + 0.01)
        : [...ZOOM_STEPS].reverse().find((step) => step < scale - 0.01);

    if (next) {
      current.currentScaleValue = String(next);
    }
  }

  function chooseTool(next: Tool) {
    const current = viewer();
    const pdf = libRef.current?.pdf;

    if (!current || !pdf) return;

    const chosen = tool === next ? "none" : next;
    const types = pdf.AnnotationEditorType;
    const mode = {
      none: types.NONE,
      highlight: types.HIGHLIGHT,
      ink: types.INK,
      text: types.FREETEXT,
    }[chosen];

    current.annotationEditorMode = { mode };
    setTool(chosen);
  }

  function history(action: "undo" | "redo") {
    viewer()?._layerProperties.annotationEditorUIManager?.[action]();
  }

  function find(next: string, again = false, backwards = false) {
    busRef.current?.dispatch("find", {
      source: wrapper.current,
      type: again ? "again" : "",
      query: next,
      caseSensitive: false,
      entireWord: false,
      highlightAll: true,
      findPrevious: backwards,
      matchDiacritics: false,
    });
  }

  function toggleSearch() {
    if (searching) {
      setSearching(false);
      setQuery("");
      setMatches(undefined);
      busRef.current?.dispatch("findbarclose", { source: wrapper.current });
    } else {
      setSearching(true);
      setTimeout(() => searchInput.current?.focus(), 0);
    }
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void wrapper.current?.requestFullscreen();
    }
  }

  const ready = status === "ready";

  const toolButton = (value: Tool, label: string, path: string): ReactNode => (
    <button
      aria-label={label}
      aria-pressed={tool === value}
      className={toolbarButton}
      disabled={!ready}
      key={value}
      onClick={() => chooseTool(value)}
      title={label}
      type="button"
    >
      <Icon path={path} />
    </button>
  );

  return (
    <div
      className="bg-surface-card flex h-full min-h-0 w-full flex-col"
      ref={wrapper}
    >
      <div
        aria-label="Ferramentas do documento"
        className="border-border-default bg-surface-table-head flex flex-wrap items-center gap-0.5 border-b px-2 py-1"
        role="toolbar"
      >
        <button
          aria-label="Página anterior"
          className={toolbarButton}
          disabled={!ready || page <= 1}
          onClick={() => viewer()?.previousPage()}
          title="Página anterior"
          type="button"
        >
          <Icon path={icons.up} />
        </button>
        <button
          aria-label="Próxima página"
          className={toolbarButton}
          disabled={!ready || page >= pageCount}
          onClick={() => viewer()?.nextPage()}
          title="Próxima página"
          type="button"
        >
          <Icon path={icons.down} />
        </button>
        <label className="text-text-secondary flex items-center gap-1 text-xs tabular-nums">
          <span className="sr-only">Página</span>
          <input
            className="border-border-default focus-visible:border-focus bg-surface-card h-7 w-10 rounded-md border text-center text-sm focus-visible:outline-none"
            disabled={!ready}
            inputMode="numeric"
            onBlur={() => goToPage(pageText)}
            onChange={(event) => setPageText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") goToPage(pageText);
            }}
            value={pageText}
          />
          <span aria-hidden="true">/ {pageCount || "–"}</span>
        </label>

        <Divider />

        <button
          aria-label="Diminuir zoom"
          className={toolbarButton}
          disabled={!ready}
          onClick={() => zoomBy(-1)}
          title="Diminuir zoom"
          type="button"
        >
          <Icon path={icons.minus} />
        </button>
        <button
          aria-label="Aumentar zoom"
          className={toolbarButton}
          disabled={!ready}
          onClick={() => zoomBy(1)}
          title="Aumentar zoom"
          type="button"
        >
          <Icon path={icons.plus} />
        </button>

        <Divider />

        <button
          aria-expanded={searching}
          aria-label="Buscar no documento"
          aria-pressed={searching}
          className={toolbarButton}
          disabled={!ready}
          onClick={toggleSearch}
          title="Buscar no documento"
          type="button"
        >
          <Icon path={icons.search} />
        </button>

        <Divider />

        {toolButton("highlight", "Realçar texto", icons.highlight)}
        {toolButton("ink", "Desenhar", icons.pen)}
        {toolButton("text", "Adicionar texto", icons.text)}
        <button
          aria-label="Desfazer marcação"
          className={toolbarButton}
          disabled={!ready || !editor.canUndo}
          onClick={() => history("undo")}
          title="Desfazer marcação"
          type="button"
        >
          <Icon path={icons.undo} />
        </button>
        <button
          aria-label="Refazer marcação"
          className={toolbarButton}
          disabled={!ready || !editor.canRedo}
          onClick={() => history("redo")}
          title="Refazer marcação"
          type="button"
        >
          <Icon path={icons.redo} />
        </button>

        <button
          aria-label={isExpanded ? "Sair da tela cheia" : "Ampliar documento"}
          aria-pressed={isExpanded}
          className={`${toolbarButton} ml-auto`}
          disabled={!ready}
          onClick={toggleFullscreen}
          title={isExpanded ? "Sair da tela cheia" : "Ampliar documento"}
          type="button"
        >
          <Icon path={icons.expand} />
        </button>
      </div>

      {searching ? (
        <form
          className="border-border-default bg-surface-card flex items-center gap-1 border-b px-2 py-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            find(query, true);
          }}
          role="search"
        >
          <label className="min-w-0 flex-1">
            <span className="sr-only">Buscar no documento</span>
            <input
              className="border-border-default focus-visible:border-focus focus-visible:ring-focus/15 h-8 w-full rounded-md border px-2.5 text-sm focus-visible:ring-3 focus-visible:outline-none"
              onChange={(event) => {
                setQuery(event.target.value);
                find(event.target.value);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") toggleSearch();
              }}
              placeholder="Buscar no documento"
              ref={searchInput}
              type="search"
              value={query}
            />
          </label>
          <p
            aria-live="polite"
            className="text-text-secondary min-w-16 text-center text-xs tabular-nums"
          >
            {query === ""
              ? ""
              : matches && matches.total > 0
                ? `${matches.current} de ${matches.total}`
                : "Sem resultados"}
          </p>
          <button
            aria-label="Resultado anterior"
            className={toolbarButton}
            disabled={!matches || matches.total === 0}
            onClick={() => find(query, true, true)}
            title="Resultado anterior"
            type="button"
          >
            <Icon path={icons.up} />
          </button>
          {/* A submit button: the form moves to the next match, by click or Enter. */}
          <button
            aria-label="Próximo resultado"
            className={toolbarButton}
            disabled={!matches || matches.total === 0}
            title="Próximo resultado"
            type="submit"
          >
            <Icon path={icons.down} />
          </button>
          <button
            aria-label="Fechar busca"
            className={toolbarButton}
            onClick={toggleSearch}
            title="Fechar busca"
            type="button"
          >
            <Icon path={icons.close} />
          </button>
        </form>
      ) : null}

      <div className="bg-surface-card relative min-h-0 flex-1">
        {status === "loading" ? (
          <p
            className="text-text-secondary absolute inset-0 z-10 flex items-center justify-center gap-2 text-sm"
            role="status"
          >
            <span
              aria-hidden="true"
              className="border-border-default border-t-brand-navy size-4 animate-spin rounded-full border-2 motion-reduce:animate-none"
            />
            Carregando documento…
          </p>
        ) : null}
        <div
          className="absolute inset-0 overflow-auto"
          ref={container}
          tabIndex={0}
        >
          <div
            className="pdfViewer [&_.page]:outline-border-default [&_.page]:outline [&_.page]:outline-1"
            ref={viewerElement}
          />
        </div>
      </div>

      {tool === "none" && !editor.canUndo ? null : (
        <p className="border-border-default text-text-secondary bg-surface-card border-t px-3 py-1.5 text-xs">
          As marcações ficam só nesta tela. Nada foi salvo nem enviado.
        </p>
      )}
    </div>
  );
}
