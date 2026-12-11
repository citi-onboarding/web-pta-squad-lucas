import { describe, expect, it } from "vitest";

import { loadIssueSchema, loadReportSchema } from "../types/load-report";
import {
  emptyReport,
  makeGroup,
  makeIssue,
  makeIssueDetail,
  makeReport,
  makeTitlesFile,
  RECORDED_AT,
  RUN_ID,
} from "./fixtures";

const accepts = (body: unknown) => loadReportSchema.safeParse(body).success;
const acceptsIssue = (body: unknown) => loadIssueSchema.safeParse(body).success;

const withFile = (overrides: Record<string, unknown>) =>
  makeReport([makeTitlesFile(overrides)]);

const withGroup = (overrides: Record<string, unknown>) =>
  withFile({ issueGroups: [makeGroup(overrides)] });

const withIssue = (overrides: Record<string, unknown>) =>
  withGroup({ issues: [makeIssue(overrides)] });

const counts = [
  "readCount",
  "loadedCount",
  "correctedCount",
  "discardedCount",
  "pendingCount",
];

describe("loadReportSchema accepts", () => {
  it("a report of the contract, reading the recording time as an instant", () => {
    const report = loadReportSchema.parse(makeReport());

    expect(report.run).toEqual({
      runId: RUN_ID,
      recordedAt: Date.parse(RECORDED_AT),
    });
    expect(report.files.map((file) => file.sourceFile)).toEqual([
      "Clientes - Comercial.xlsx",
      "Pedidos 2025-2026 - Comercial.xlsx",
      "titulos.csv",
    ]);
    expect(report.files[2]).toMatchObject({
      readCount: 8313,
      loadedCount: 8216,
      correctedCount: 364,
      discardedCount: 43,
      pendingCount: 54,
      correctionsByType: [
        { correctionType: "customer_resolved_by_name", count: 300 },
        { correctionType: "status_reconciled_from_payment_date", count: 64 },
      ],
    });
    expect(report.files[2]?.issueGroups[0]).toMatchObject({
      problemType: "missing_customer_id",
      outcome: "PENDING",
      count: 36,
    });
    expect(report.files[2]?.issueGroups[0]?.issues[0]).toEqual(makeIssue());
  });

  it("No run recorded: run null and no file", () => {
    expect(loadReportSchema.parse(emptyReport)).toEqual(emptyReport);
  });

  it.each([
    ["an empty outcome", withGroup({ outcome: null })],
    ["each outcome PENDING", withGroup({ outcome: "PENDING" })],
    ["each outcome DISCARDED", withGroup({ outcome: "DISCARDED" })],
    ["each outcome ERP_PREVAILED", withGroup({ outcome: "ERP_PREVAILED" })],
    ["an issue without key", withIssue({ key: null })],
    ["an unknown problem code", withGroup({ problemType: "new_reason_code" })],
    [
      "an unknown correction code",
      withFile({
        correctionsByType: [{ correctionType: "new_correction", count: 1 }],
      }),
    ],
    [
      "a file without corrections or problems",
      withFile({ correctionsByType: [], issueGroups: [] }),
    ],
    [
      "a numeric time-zone offset",
      makeReport(undefined, {
        runId: RUN_ID,
        recordedAt: "2026-12-09T18:05:00-03:00",
      }),
    ],
    ["a field the contract does not name", { ...makeReport(), total: 3 }],
  ])("%s", (_, body) => {
    expect(accepts(body)).toBe(true);
  });

  it.each(counts)("a %s of zero", (field) => {
    expect(accepts(withFile({ [field]: 0 }))).toBe(true);
  });
});

describe("loadReportSchema refuses", () => {
  it.each(counts)("Response outside the contract: a negative %s", (field) => {
    // The same report without the change is accepted.
    expect(accepts(makeReport())).toBe(true);
    expect(accepts(withFile({ [field]: -1 }))).toBe(false);
  });

  it.each(counts)("a fractional %s", (field) => {
    expect(accepts(makeReport())).toBe(true);
    expect(accepts(withFile({ [field]: 1.5 }))).toBe(false);
  });

  it.each([
    ["an unknown outcome", withGroup({ outcome: "RESOLVED" })],
    ["a group count of zero", withGroup({ count: 0 })],
    ["a negative group count", withGroup({ count: -1 })],
    ["an issue id that is not a UUID", withIssue({ id: "abc" })],
    ["a row number of zero", withIssue({ rowNumber: 0 })],
    ["a fractional row number", withIssue({ rowNumber: 1.5 })],
    ["a key that is not a text", withIssue({ key: 894362 })],
    [
      "a correction count of zero",
      withFile({
        correctionsByType: [
          { correctionType: "customer_resolved_by_name", count: 0 },
        ],
      }),
    ],
    [
      "a negative correction count",
      withFile({
        correctionsByType: [
          { correctionType: "customer_resolved_by_name", count: -1 },
        ],
      }),
    ],
    ["an empty file name", withFile({ sourceFile: "" })],
    ["issue groups that are not a list", withFile({ issueGroups: {} })],
    [
      "a recording time without offset",
      makeReport(undefined, {
        runId: RUN_ID,
        recordedAt: "2026-12-09T21:05:00",
      }),
    ],
    [
      "a run id that is not a UUID",
      makeReport(undefined, { runId: "run-1", recordedAt: RECORDED_AT }),
    ],
    ["run null with files", makeReport(undefined, null)],
    ["missing files", { run: null }],
    ["a missing run", { files: [] }],
  ])("%s", (_, body) => {
    expect(accepts(makeReport())).toBe(true);
    expect(accepts(body)).toBe(false);
  });

  it.each(Object.keys(makeTitlesFile()))("a file without %s", (field) => {
    const file: Record<string, unknown> = makeTitlesFile();
    delete file[field];

    expect(accepts(makeReport())).toBe(true);
    expect(accepts(makeReport([file]))).toBe(false);
  });

  it.each(Object.keys(makeGroup()))("a group without %s", (field) => {
    const group: Record<string, unknown> = makeGroup();
    delete group[field];

    expect(accepts(makeReport())).toBe(true);
    expect(accepts(withFile({ issueGroups: [group] }))).toBe(false);
  });
});

describe("loadIssueSchema", () => {
  it("accepts the detail with the original row in column order", () => {
    const issue = loadIssueSchema.parse(makeIssueDetail());

    expect(issue).toEqual(makeIssueDetail());
    expect(Object.keys(issue.row ?? {})).toEqual([
      "id_titulo",
      "id_cliente",
      "num_pedido",
    ]);
  });

  it.each([
    ["without an original row", { row: null }],
    ["without outcome and key", { outcome: null, key: null }],
    ["with an empty original row", { row: {} }],
  ])("accepts a detail %s", (_, overrides) => {
    expect(acceptsIssue(makeIssueDetail(overrides))).toBe(true);
  });

  it.each([
    ["a value that is not a text", { row: { id_titulo: 894362 } }],
    ["an unknown outcome", { outcome: "RESOLVED" }],
    ["an id that is not a UUID", { id: "abc" }],
    ["a run id that is not a UUID", { runId: "run-1" }],
    ["a row number of zero", { rowNumber: 0 }],
    ["a missing original row", { row: undefined }],
    ["an original row that is a list", { row: ["894362"] }],
  ])("refuses %s", (_, overrides) => {
    expect(acceptsIssue(makeIssueDetail())).toBe(true);
    expect(acceptsIssue(makeIssueDetail(overrides))).toBe(false);
  });
});
