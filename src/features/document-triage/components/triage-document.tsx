import { useCallback, useState } from "react";

import { SectionHeader } from "@/shared/components/section-header";

import { PdfViewer } from "./pdf-viewer";

type TriageDocumentProps = {
  file: File;
  // The PDF is the left half of the review workspace: no frame of its own.
  reviewing: boolean;
  // The temporary address of the shown file, once it exists.
  url: string | undefined;
};

export function TriageDocument({ file, reviewing, url }: TriageDocumentProps) {
  // Set when the portal's own viewer cannot open the file; the native one
  // of the browser takes over.
  const [failedFile, setFailedFile] = useState<File>();
  const useNative = failedFile === file;

  const showNative = useCallback(
    (frame: HTMLIFrameElement | null) => {
      // Read by the native viewer: no side panel, page fitted to the width.
      if (frame && url) frame.src = `${url}#navpanes=0&view=FitH`;
    },
    [url],
  );

  return (
    <section
      aria-label="Documento original"
      className={`triage-vt-doc bg-surface-card min-h-0 min-w-0 ${
        reviewing
          ? "border-border-default order-2 h-[75dvh] lg:order-none lg:col-start-1 lg:row-start-2 lg:h-auto lg:border-r"
          : "border-border-default flex flex-col self-start overflow-hidden rounded-lg border lg:sticky lg:top-12"
      }`}
    >
      {reviewing ? null : (
        <>
          <SectionHeader icon="fileText" title="Documento original" />
          <div className="border-border-default flex items-center justify-between gap-4 border-b px-4 py-2 text-sm">
            <p className="text-text-secondary min-w-0 truncate">{file.name}</p>
            {url && navigator.pdfViewerEnabled !== false ? (
              <a
                className="text-brand-navy shrink-0 font-medium underline-offset-2 hover:underline"
                href={url}
                rel="noopener"
                target="_blank"
              >
                Abrir em nova aba
              </a>
            ) : null}
          </div>
        </>
      )}
      <div className={reviewing ? "h-full" : "h-[calc(100dvh-14rem)] min-h-96"}>
        {useNative && navigator.pdfViewerEnabled === false ? (
          <p className="text-text-secondary p-4 text-sm" role="status">
            Este navegador não consegue mostrar o PDF aqui. Abra o arquivo no
            seu dispositivo para conferir.
          </p>
        ) : useNative ? (
          <iframe
            className="block h-full w-full"
            ref={showNative}
            title="PDF enviado"
          />
        ) : (
          <PdfViewer
            file={file}
            key={`${file.name}:${file.size}:${file.lastModified}`}
            onFailure={() => setFailedFile(file)}
          />
        )}
      </div>
    </section>
  );
}
