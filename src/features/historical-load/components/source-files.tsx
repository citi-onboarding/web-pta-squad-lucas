import { useId } from "react";

import { SectionHeader } from "@/shared/components/section-header";

import { formatCount } from "../lib/format-count";
import { sourceNameFor } from "../lib/source-names";
import type { LoadFile } from "../types/load-report";
import { Chevron } from "./chevron";

function FileRow({
  file,
  current,
  onChoose,
}: {
  file: LoadFile;
  current: boolean;
  onChoose: () => void;
}) {
  const sourceName = sourceNameFor(file.sourceFile);
  const pending = file.pendingCount > 0;
  const countCell = "px-1.5 py-3.5 text-right tabular-nums sm:px-3";

  return (
    <tr
      className={`border-border-default relative border-b transition-colors duration-150 last:border-b-0 motion-reduce:transition-none ${
        current ? "bg-highlight" : "hover:bg-highlight/60"
      }`}
    >
      <th
        className={`py-3.5 pr-1.5 pl-4 text-left font-normal sm:pr-3 ${
          current ? "shadow-[inset_3px_0_0_0_var(--color-brand-amber)]" : ""
        }`}
        scope="row"
      >
        <button
          aria-current={current ? "true" : undefined}
          className="focus-visible:after:outline-brand-navy block min-h-11 w-full cursor-pointer text-left after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2"
          onClick={onChoose}
          type="button"
        >
          <span
            className={`text-brand-navy block break-words ${
              current ? "font-semibold" : "font-medium"
            }`}
          >
            {sourceName ?? file.sourceFile}
          </span>
          {sourceName ? (
            <span className="text-text-secondary block text-xs break-words">
              {file.sourceFile}
            </span>
          ) : null}
        </button>
      </th>
      <td className={`${countCell} text-text-primary`}>
        {formatCount(file.loadedCount)}
      </td>
      <td className={`${countCell} text-text-primary`}>
        {formatCount(file.discardedCount)}
      </td>
      <td
        className={`${countCell} ${
          pending
            ? `font-semibold ${current ? "text-brand-navy" : "text-warning"}`
            : "text-text-primary"
        }`}
      >
        {formatCount(file.pendingCount)}
      </td>
      <td aria-hidden="true" className="w-6 pr-2 text-right sm:w-10 sm:pr-4">
        <Chevron />
      </td>
    </tr>
  );
}

// One row per file of the run, in the order received. The first cell holds a
// button stretched over the row, so the whole row is clickable.
export function SourceFiles({
  files,
  selected,
  onSelect,
}: {
  files: LoadFile[];
  selected: string;
  onSelect: (sourceFile: string) => void;
}) {
  const titleId = useId();
  const headCell = "px-1.5 py-2.5 text-right font-semibold sm:px-3";

  return (
    <section
      aria-labelledby={titleId}
      className="border-border-default bg-surface-card overflow-hidden rounded-lg border"
    >
      <SectionHeader
        icon="fileText"
        title="Arquivos de origem"
        titleId={titleId}
      />
      <table aria-labelledby={titleId} className="w-full text-left text-sm">
        <thead className="bg-surface-table-head text-text-secondary border-border-default border-b text-xs">
          <tr>
            <th
              className="py-2.5 pr-1.5 pl-4 font-semibold sm:pr-3"
              scope="col"
            >
              Arquivo
            </th>
            <th className={headCell} scope="col">
              Carregadas
            </th>
            <th className={headCell} scope="col">
              Descartadas
            </th>
            <th className={headCell} scope="col">
              Pendentes
            </th>
            <td aria-hidden="true" />
          </tr>
        </thead>
        <tbody>
          {files.map((file) => (
            <FileRow
              current={file.sourceFile === selected}
              file={file}
              key={file.sourceFile}
              onChoose={() => onSelect(file.sourceFile)}
            />
          ))}
        </tbody>
      </table>
    </section>
  );
}
