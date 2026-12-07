import { useId } from "react";

import { MAX_FILE_BYTES } from "../lib/check-file";
import { formatFileSize, MB } from "../lib/format-file-size";

const LIMIT_IN_MB = MAX_FILE_BYTES / MB;

const icons = {
  upload: "M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4",
  folder: "M3 6h6l2 2h10v11H3z",
  pdf: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
};

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      className="size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d={icons[name]} />
    </svg>
  );
}

// Looks like a button; the click lands on the file input lying over it.
const fakeButton =
  "inline-flex shrink-0 items-center gap-2 rounded-md border px-3 py-1.5 font-medium";

function FileCard({ file, buttonStyle }: { file: File; buttonStyle: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-white p-3">
      <span className="rounded-md bg-amber-100 p-2 text-amber-800">
        <Icon name="pdf" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium" title={file.name}>
          {file.name}
        </p>
        <p className="text-sm">{formatFileSize(file.size)}</p>
      </div>
      <span className={buttonStyle}>Trocar</span>
    </div>
  );
}

// Shown with no file, and with a refused one, which gets no card.
function EmptyArea({
  fileName,
  buttonStyle,
}: {
  fileName: string | undefined;
  buttonStyle: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border-2 border-dashed p-6 text-center">
      <span className="rounded-full bg-amber-100 p-3 text-amber-800">
        <Icon name="upload" />
      </span>
      <span className={buttonStyle}>
        <Icon name="folder" />
        Escolher arquivo
      </span>
      <div className="w-full min-w-0">
        <p className="break-words">{fileName ?? "Nenhum arquivo escolhido."}</p>
        <p className="text-sm">Envie um PDF de até {LIMIT_IN_MB} MB.</p>
      </div>
    </div>
  );
}

type TriageFilePickerProps = {
  file: File | undefined;
  isAccepted: boolean;
  disabled: boolean;
  // Answers whether the choice was taken.
  onChoose: (file: File | undefined) => boolean;
};

export function TriageFilePicker({
  file,
  isAccepted,
  disabled,
  onChoose,
}: TriageFilePickerProps) {
  const inputId = useId();
  // Grayed rather than faded, so that the text stays readable.
  const buttonStyle = `${fakeButton} ${
    disabled
      ? "border-slate-300 bg-slate-100 text-slate-600"
      : "border-foreground text-foreground bg-white"
  }`;

  return (
    <div className="w-full">
      <label className="font-medium" htmlFor={inputId}>
        Arquivo PDF
      </label>
      <div className="focus-within:ring-foreground relative mt-1 rounded-lg focus-within:ring-2 focus-within:ring-offset-2">
        {/* Transparent over the whole area, so that the browser keeps the
            click, keyboard and drop behavior of its own control. */}
        <input
          accept="application/pdf,.pdf"
          className="absolute inset-0 size-full cursor-pointer opacity-0 file:cursor-pointer disabled:cursor-default"
          disabled={disabled}
          id={inputId}
          onChange={(event) => {
            if (!onChoose(event.target.files?.[0])) {
              // So that choosing the same file again is noticed.
              event.target.value = "";
            }
          }}
          title={file?.name}
          type="file"
        />
        {file && isAccepted ? (
          <FileCard buttonStyle={buttonStyle} file={file} />
        ) : (
          <EmptyArea buttonStyle={buttonStyle} fileName={file?.name} />
        )}
      </div>
    </div>
  );
}
