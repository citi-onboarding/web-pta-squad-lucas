import { describe, expect, it } from "vitest";

import { sourceNameFor } from "../lib/source-names";

describe("sourceNameFor", () => {
  it.each([
    ["Clientes - Comercial.xlsx", "Clientes"],
    ["Pedidos 2025-2026 - Comercial.xlsx", "Pedidos"],
    ["titulos.csv", "Títulos"],
  ])("names %s as %s", (sourceFile, name) => {
    expect(sourceNameFor(sourceFile)).toBe(name);
  });

  it.each([
    "novos-clientes.csv",
    "Titulos.csv",
    "clientes - comercial.xlsx",
    "",
    "constructor",
    "toString",
  ])("Unknown file name: %j has no source name", (sourceFile) => {
    expect(sourceNameFor(sourceFile)).toBeNull();
  });
});
