import { describe, expect, it } from "vitest";

import { formatLoadedShare, getLoadTotals } from "../lib/load-totals";
import { loadReportSchema } from "../types/load-report";
import {
  makeCustomersFile,
  makeEmptyFile,
  makeOrdersFile,
  makeReport,
  makeTitlesFile,
} from "./fixtures";

// Parsed, so the files have the types of the contract.
const filesOf = (...files: Record<string, unknown>[]) =>
  loadReportSchema.parse(makeReport(files)).files;

describe("getLoadTotals", () => {
  it("Totals of the run: sums the five counts over every file", () => {
    const files = filesOf(
      makeCustomersFile(),
      makeOrdersFile(),
      makeTitlesFile(),
    );

    expect(getLoadTotals(files)).toEqual({
      readCount: 23811,
      loadedCount: 23665,
      correctedCount: 1143,
      discardedCount: 89,
      pendingCount: 57,
    });
  });

  it("Corrected rows are not the sum of the corrections", () => {
    const files = filesOf(makeOrdersFile());
    const corrections = files[0]!.correctionsByType.reduce(
      (sum, { count }) => sum + count,
      0,
    );

    expect(corrections).toBe(789);
    expect(getLoadTotals(files).correctedCount).toBe(777);
  });

  it("returns zeros for a run with no file", () => {
    expect(getLoadTotals([])).toEqual({
      readCount: 0,
      loadedCount: 0,
      correctedCount: 0,
      discardedCount: 0,
      pendingCount: 0,
    });
  });

  it("returns zeros when no row was read", () => {
    expect(getLoadTotals(filesOf(makeEmptyFile()))).toEqual({
      readCount: 0,
      loadedCount: 0,
      correctedCount: 0,
      discardedCount: 0,
      pendingCount: 0,
    });
  });
});

describe("formatLoadedShare", () => {
  it.each([
    [23665, 23811, "99,39%"],
    [8216, 8313, "98,83%"],
    [1, 8, "12,50%"],
    [1, 3, "33,33%"],
    [5, 5, "100,00%"],
    [0, 5, "0,00%"],
  ])("%i loaded of %i read is %s", (loaded, read, share) => {
    expect(formatLoadedShare(loaded, read)).toBe(share);
  });

  it("No row read: there is no share", () => {
    expect(formatLoadedShare(0, 0)).toBeNull();
  });
});
