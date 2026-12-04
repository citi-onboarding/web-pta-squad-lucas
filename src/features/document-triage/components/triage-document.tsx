import { useCallback } from "react";

export function TriageDocument({ file }: { file: File }) {
  // The temporary URL lives exactly as long as the frame that shows it.
  const showFile = useCallback(
    (frame: HTMLIFrameElement) => {
      // Always as PDF: a blob URL runs in the portal's origin, so a file
      // declaring another type, such as HTML, must not be handled as that.
      const url = URL.createObjectURL(
        file.slice(0, file.size, "application/pdf"),
      );
      frame.src = url;

      return () => URL.revokeObjectURL(url);
    },
    [file],
  );

  return (
    <section aria-labelledby="triage-document-title" className="min-w-0">
      <h2 className="text-lg font-semibold" id="triage-document-title">
        Documento enviado
      </h2>
      <p className="break-words">{file.name}</p>

      {navigator.pdfViewerEnabled === false ? (
        <p className="mt-2">
          Este navegador não consegue mostrar o PDF aqui. Abra o arquivo no seu
          dispositivo para conferir.
        </p>
      ) : (
        <iframe
          // A new frame per file, so replacing it adds no history entry.
          key={`${file.name}:${file.size}:${file.lastModified}`}
          className="mt-2 h-[70vh] w-full rounded-md border"
          ref={showFile}
          title="PDF enviado"
        />
      )}
    </section>
  );
}
