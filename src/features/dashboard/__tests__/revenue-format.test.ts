import { expect, it } from "vitest";

const modules = import.meta.glob<{
  weekRangeLong: (start: string, end: string) => string;
  weekRangeShort: (start: string, end: string) => string;
  stateName: (state: string) => string;
}>("../lib/revenue-format.ts");
const load = modules["../lib/revenue-format.ts"];

it("formats short and long calendar ranges across months and years", async () => {
  const { weekRangeLong, weekRangeShort } = await load();
  expect(typeof weekRangeLong).toBe("function");
  expect(typeof weekRangeShort).toBe("function");
  expect(weekRangeLong("2026-11-30", "2026-12-06")).toBe(
    "30 nov – 06 dez, 2026",
  );
  expect(weekRangeLong("2026-12-28", "2027-01-03")).toBe(
    "28 dez de 2026 – 03 jan de 2027",
  );
  expect(weekRangeShort("2026-11-23", "2026-11-29")).toBe("23 nov – 29 nov");
});

it("names a known state and preserves an unknown code", async () => {
  const { stateName } = await load();
  expect(typeof stateName).toBe("function");
  expect(stateName("PE")).toBe("Pernambuco");
  expect(stateName("ZZ")).toBe("ZZ");
});
