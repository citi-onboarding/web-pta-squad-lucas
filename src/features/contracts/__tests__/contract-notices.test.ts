import { expect, it } from "vitest";

import { contracts } from "./fixtures";

type Notice = {
  total: number;
  upcoming: number;
  overdue: number;
  nextDeadline: string | null;
};
const modules = import.meta.glob<{
  summarizeContractNotices: (items: typeof contracts) => Notice;
  describeContractNotices: (notices: Notice) => string;
}>("../lib/contract-notices.ts");

const load = modules["../lib/contract-notices.ts"];

it("counts only the two notice statuses and selects the earliest upcoming deadline", async () => {
  expect(load, "the dashboard notice summary exists").toBeDefined();
  if (!load) return;
  const { summarizeContractNotices } = await load();
  const items = contracts
    .map((contract) =>
      contract.id === "ctr-3"
        ? { ...contract, noticeDeadline: "2026-12-21" }
        : contract,
    )
    .reverse();
  expect(summarizeContractNotices(items)).toEqual({
    total: 3,
    upcoming: 2,
    overdue: 1,
    nextDeadline: "2026-12-15",
  });
  expect(summarizeContractNotices([])).toEqual({
    total: 0,
    upcoming: 0,
    overdue: 0,
    nextDeadline: null,
  });
});

it.each([
  [
    { total: 3, upcoming: 2, overdue: 1, nextDeadline: "2026-12-15" },
    "2 até 15/12 e 1 com prazo vencido",
  ],
  [
    { total: 2, upcoming: 2, overdue: 0, nextDeadline: "2026-12-15" },
    "2 até 15/12",
  ],
  [
    { total: 1, upcoming: 0, overdue: 1, nextDeadline: null },
    "1 com prazo vencido",
  ],
  [
    { total: 0, upcoming: 0, overdue: 0, nextDeadline: null },
    "Nenhum aviso pendente",
  ],
] as const)("describes the pending notices as %j", async (notice, expected) => {
  expect(load, "the dashboard notice summary exists").toBeDefined();
  if (!load) return;
  const { describeContractNotices } = await load();
  expect(describeContractNotices(notice)).toBe(expected);
});
