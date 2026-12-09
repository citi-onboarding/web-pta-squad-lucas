import { describe, expect, it } from "vitest";

import { formatAmountInput, parseTypedAmount } from "../lib/amount";

describe("formatAmountInput", () => {
  it.each([
    [3_500_000, "35.000,00"],
    [5_000_000, "50.000,00"],
    [0, "0,00"],
    [5, "0,05"],
    [29, "0,29"],
    [50_050, "500,50"],
    [123_456_789, "1.234.567,89"],
    [2_147_483_647, "21.474.836,47"],
  ])("shows %i cents as %s", (cents, shown) => {
    expect(formatAmountInput(cents)).toBe(shown);
  });
});

describe("parseTypedAmount", () => {
  it.each([
    ["35000", 3_500_000],
    ["35.000", 3_500_000],
    ["35.000,5", 3_500_050],
    ["35.000,00", 3_500_000],
    ["R$ 35.000,00", 3_500_000],
    ["R$35.000,00", 3_500_000],
    [" 35.000,00 ", 3_500_000],
    ["0,29", 29],
    ["0", 0],
    ["1.234.567,89", 123_456_789],
    ["21.474.836,47", 2_147_483_647],
  ])("reads %j as %i cents", (typed, cents) => {
    expect(parseTypedAmount(typed)).toEqual({ ok: true, cents });
  });

  it.each([
    "35,000.00",
    "35.000,001",
    "",
    "   ",
    "R$",
    "35.00",
    "1234.567",
    "-1",
    "1e5",
    "35.000,",
    ",50",
    "35 000",
    "35.0000",
    "trinta e cinco mil",
  ])("refuses %j as outside the pt-BR format", (typed) => {
    expect(parseTypedAmount(typed)).toEqual({ ok: false, reason: "format" });
  });

  it.each(["21.474.836,48", "2147483647,00", "99999999999999999999"])(
    "refuses %j as above the maximum",
    (typed) => {
      expect(parseTypedAmount(typed)).toEqual({
        ok: false,
        reason: "too_large",
      });
    },
  );
});
