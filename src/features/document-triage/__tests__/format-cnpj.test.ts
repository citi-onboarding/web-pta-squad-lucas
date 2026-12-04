import { describe, expect, it } from "vitest";

import { formatCnpj } from "../lib/format-cnpj";

describe("formatCnpj", () => {
  it("formats 14 digits as 00.000.000/0000-00", () => {
    expect(formatCnpj("12345678000195")).toBe("12.345.678/0001-95");
  });

  it.each([
    ["an empty value", ""],
    ["13 digits", "1234567800019"],
    ["15 digits", "123456780001950"],
    ["14 characters with letters", "12ABC34501DE35"],
    ["an already formatted value", "12.345.678/0001-95"],
  ])("returns %s unchanged", (_, value) => {
    expect(formatCnpj(value)).toBe(value);
  });

  it("keeps leading zeros", () => {
    expect(formatCnpj("00000000000191")).toBe("00.000.000/0001-91");
  });
});
