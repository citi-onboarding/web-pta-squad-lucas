import { describe, expect, it } from "vitest";

import { formatMoney } from "../lib/format-money";

describe("Money in US dollars", () => {
  it.each([
    [1785000, "US$ 0,01785"],
    [1785001, "US$ 0,01785"],
    [12345, "US$ 0,0001235"],
    [1, "US$ 0,00000001"],
    [1000000, "US$ 0,01"],
    [50000000, "US$ 0,50"],
  ])("Amounts below one dollar: %i reads %s", (microcents, text) => {
    expect(formatMoney(microcents)).toBe(text);
  });

  it.each([
    [100000000, "US$ 1,00"],
    [123456789, "US$ 1,23"],
    [199999999, "US$ 2,00"],
    [150000000000, "US$ 1.500,00"],
  ])("Amounts of one dollar or more: %i reads %s", (microcents, text) => {
    expect(formatMoney(microcents)).toBe(text);
  });

  // 1.005 has no exact binary form: a floating-point division would round down.
  it("rounds an exact half of a cent up, with integers only", () => {
    expect(formatMoney(100500000)).toBe("US$ 1,01");
  });

  it("keeps the largest safe integer exact", () => {
    expect(formatMoney(Number.MAX_SAFE_INTEGER)).toBe("US$ 90.071.992,55");
  });

  it("Rounding that reaches one dollar", () => {
    expect(formatMoney(99999999)).toBe("US$ 1,00");
  });

  it("Zero and no cost", () => {
    expect(formatMoney(0)).toBe("US$ 0,00");
    expect(formatMoney(null)).toBe("—");
  });
});
