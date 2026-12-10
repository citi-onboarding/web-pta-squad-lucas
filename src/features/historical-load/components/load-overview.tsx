import { useId } from "react";

import { SectionHeader } from "@/shared/components/section-header";

import { formatCount, formatCountWithNoun } from "../lib/format-count";
import { formatLoadedShare, getLoadTotals } from "../lib/load-totals";
import type { LoadFile } from "../types/load-report";
import { LoadBar } from "./load-bar";
import { MetricStrip } from "./metric-strip";

// The totals of the run, the bar of its rows and the share loaded (design D11).
export function LoadOverview({ files }: { files: LoadFile[] }) {
  const titleId = useId();
  const totals = getLoadTotals(files);
  const share = formatLoadedShare(totals.loadedCount, totals.readCount);

  const metrics = [
    { label: "Linhas lidas", value: formatCount(totals.readCount) },
    { label: "Linhas carregadas", value: formatCount(totals.loadedCount) },
    { label: "Linhas descartadas", value: formatCount(totals.discardedCount) },
    { label: "Linhas pendentes", value: formatCount(totals.pendingCount) },
  ];

  return (
    <section
      aria-labelledby={titleId}
      className="border-border-default bg-surface-card overflow-hidden rounded-lg border"
    >
      <SectionHeader
        aside={formatCountWithNoun(files.length, {
          one: "arquivo processado",
          many: "arquivos processados",
          none: "Nenhum arquivo processado",
        })}
        icon="database"
        title="Visão geral da carga"
        titleId={titleId}
      />
      <div className="p-4">
        <MetricStrip items={metrics} size="large" />
        <LoadBar
          discarded={totals.discardedCount}
          loaded={totals.loadedCount}
          pending={totals.pendingCount}
        />
        <div className="text-text-secondary mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm">
          {share ? <p>{`${share} das linhas carregadas`}</p> : <span />}
          <p>
            {formatCountWithNoun(totals.correctedCount, {
              one: "linha carregada com correção",
              many: "linhas carregadas com correção",
              none: "Nenhuma linha carregada com correção",
            })}
          </p>
        </div>
      </div>
    </section>
  );
}
