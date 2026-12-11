import type { LoadFile } from "../types/load-report";

export type LoadTotals = {
  readCount: number;
  loadedCount: number;
  correctedCount: number;
  discardedCount: number;
  pendingCount: number;
};

// The five counts summed over the files. The corrected rows are the sum of each
// file's corrected rows, never of the corrections by type: one row can carry
// several corrections (design D13).
export function getLoadTotals(files: LoadFile[]): LoadTotals {
  const totals: LoadTotals = {
    readCount: 0,
    loadedCount: 0,
    correctedCount: 0,
    discardedCount: 0,
    pendingCount: 0,
  };

  for (const file of files) {
    totals.readCount += file.readCount;
    totals.loadedCount += file.loadedCount;
    totals.correctedCount += file.correctedCount;
    totals.discardedCount += file.discardedCount;
    totals.pendingCount += file.pendingCount;
  }

  return totals;
}

const shareFormat = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// "99,39%": loaded over read rows. `null` when no row was read.
export function formatLoadedShare(
  loadedCount: number,
  readCount: number,
): string | null {
  if (readCount === 0) return null;

  return `${shareFormat.format((loadedCount / readCount) * 100)}%`;
}
