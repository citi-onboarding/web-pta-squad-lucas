import { useEffect, useId, useRef, useState } from "react";

import { LineIcon } from "@/shared/components/line-icon";

import { MAX_FILE_BYTES } from "../lib/check-file";
import { formatFileSize, MB } from "../lib/format-file-size";

const LIMIT_IN_MB = MAX_FILE_BYTES / MB;

// Looks like a button; the click lands on the file input lying over it.
const fakeButton =
  "inline-flex shrink-0 items-center rounded-md border px-4 py-2 text-sm font-medium";

const area =
  "rounded-lg border border-dashed transition duration-150 motion-reduce:transition-none";

// The input lies over the area, so it is the one hovered or dragged onto.
function areaColors(isDragging: boolean) {
  if (isDragging) return "border-focus bg-surface-selected";
  return "border-slate-400 bg-surface-muted peer-enabled:peer-hover:bg-surface-hover";
}

type AreaProps = {
  buttonStyle: string;
  colors: string;
  isDragging: boolean;
};

function FileCard({
  file,
  buttonStyle,
  colors,
  compact,
  isDragging,
  onNavy,
}: AreaProps & { file: File; compact: boolean; onNavy: boolean }) {
  const frame = compact
    ? `${onNavy ? "peer-enabled:peer-hover:bg-white/10" : "peer-enabled:peer-hover:bg-surface-hover"} ${
        isDragging ? "bg-white/20 ring-2 ring-white/60" : ""
      } rounded-md px-2 py-1 transition duration-150`
    : `${area} ${colors} flex-1 justify-center p-4`;

  return (
    <div
      className={`${frame} animate-file-in flex items-center gap-3 motion-reduce:animate-none`}
      // A new file replays the entrance, even over the previous one.
      key={`${file.name}-${file.size}-${file.lastModified}`}
    >
      <LineIcon name="fileCheck" size="size-6" />
      <div className="min-w-0">
        <p
          className={`truncate font-medium ${onNavy ? "text-white" : "text-text-primary"}`}
          title={file.name}
        >
          {file.name}
        </p>
        <p
          className={`text-sm tabular-nums ${onNavy ? "text-on-navy-muted" : "text-text-secondary"}`}
        >
          {formatFileSize(file.size)}
        </p>
      </div>
      <span className={buttonStyle}>Trocar</span>
    </div>
  );
}

// Shown with no file, and with a refused one, which gets no card.
function EmptyArea({
  fileName,
  buttonStyle,
  colors,
  isDragging,
}: AreaProps & { fileName: string | undefined }) {
  return (
    <div
      className={`${area} ${colors} flex min-h-72 flex-1 flex-col items-center justify-center gap-4 px-6 py-8 text-center`}
    >
      <div
        className={
          isDragging ? "animate-drop-hint motion-reduce:animate-none" : ""
        }
      >
        <LineIcon name="fileUp" size="size-11" />
      </div>
      <div className="w-full min-w-0">
        <p className="text-brand-navy text-lg font-medium break-words">
          {isDragging
            ? "Solte o PDF para adicionar"
            : (fileName ?? "Arraste seu documento até aqui")}
        </p>
        <p className="text-text-secondary mt-1 text-sm">
          ou selecione um arquivo do seu computador
        </p>
      </div>
      <span className={`${buttonStyle} gap-2`}>
        <svg
          aria-hidden="true"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.75"
          viewBox="0 0 24 24"
        >
          <path d="M3 6h6l2 2h10v11H3z" />
        </svg>
        Escolher arquivo
      </span>
      <p className="text-text-secondary text-xs">
        Formato PDF · Até {LIMIT_IN_MB} MB
      </p>
    </div>
  );
}

type TriageFilePickerProps = {
  // A single line, for when the proposal takes the page.
  compact?: boolean;
  // Drawn on the navy header of the review workspace.
  onNavy?: boolean;
  file: File | undefined;
  isAccepted: boolean;
  disabled: boolean;
  // Answers whether the choice was taken.
  onChoose: (file: File | undefined) => boolean;
};

export function TriageFilePicker({
  compact = false,
  onNavy = false,
  file,
  isAccepted,
  disabled,
  onChoose,
}: TriageFilePickerProps) {
  const inputId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const onChooseRef = useRef(onChoose);
  useEffect(() => {
    onChooseRef.current = onChoose;
  });

  // A PDF dropped beside the area would make the browser open it and leave the
  // portal, so the page takes that drop. The file control keeps its own drops
  // and its own drag events, which this does not touch.
  useEffect(() => {
    if (disabled) return;
    const outside = (event: DragEvent) =>
      (event.dataTransfer?.types.includes("Files") ?? false) &&
      (event.target as HTMLElement | null)?.tagName !== "INPUT";
    const over = (event: DragEvent) => {
      if (outside(event)) event.preventDefault();
    };
    const drop = (event: DragEvent) => {
      if (!outside(event)) return;
      event.preventDefault();
      const dropped = event.dataTransfer?.files[0];
      if (dropped) onChooseRef.current(dropped);
    };
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
    };
  }, [disabled]);

  // Grayed rather than faded, so that the text stays readable.
  const buttonStyle = `${fakeButton} ${
    onNavy
      ? disabled
        ? "border-white/20 text-white/60"
        : "border-white/30 text-white"
      : disabled
        ? "border-slate-300 bg-slate-100 text-slate-600"
        : "border-slate-300 text-brand-navy bg-surface-card"
  }`;
  const dragging = isDragging && !disabled;
  const colors = areaColors(dragging);

  return (
    <div className="flex w-full flex-1 flex-col">
      <label className="sr-only" htmlFor={inputId}>
        Arquivo PDF
      </label>
      <div className="focus-within:ring-focus relative flex flex-1 flex-col rounded-lg focus-within:ring-2 focus-within:ring-offset-2">
        {/* Transparent over the whole area, so that the browser keeps the
            click, keyboard and drop behavior of its own control. */}
        <input
          accept="application/pdf,.pdf"
          className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0 file:cursor-pointer disabled:cursor-default"
          disabled={disabled}
          id={inputId}
          onChange={(event) => {
            if (!onChoose(event.target.files?.[0])) {
              // So that choosing the same file again is noticed.
              event.target.value = "";
            }
          }}
          onDragEnter={() => setIsDragging(true)}
          onDragLeave={() => setIsDragging(false)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            // Taken here rather than left to the control, which did not always
            // fill itself from a drop.
            event.preventDefault();
            setIsDragging(false);
            const dropped = event.dataTransfer.files[0];
            if (dropped) onChoose(dropped);
          }}
          title={file?.name}
          type="file"
        />
        {file && isAccepted ? (
          <FileCard
            buttonStyle={buttonStyle}
            colors={colors}
            compact={compact}
            file={file}
            isDragging={dragging}
            onNavy={onNavy}
          />
        ) : (
          <EmptyArea
            buttonStyle={buttonStyle}
            colors={colors}
            fileName={file?.name}
            isDragging={dragging}
          />
        )}
      </div>
    </div>
  );
}
