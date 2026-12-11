// Change s3-10-web-history-load-report, requirement "Problem detail with the
// original row and reason" (design D19): the summary of the original row.
import { describe, expect, it } from "vitest";

import { rowSummaryFor } from "../lib/row-summary";

describe("rowSummaryFor", () => {
  it("summarizes a titles row", () => {
    expect(
      rowSummaryFor("titulos.csv", { id_titulo: "894362", valor: "7017,28" }),
    ).toEqual([
      { label: "Título", value: "894362" },
      { label: "Valor original", value: "7017,28" },
    ]);
  });

  it("summarizes an orders row by the column with U+00BA", () => {
    expect(
      rowSummaryFor("Pedidos 2025-2026 - Comercial.xlsx", {
        Produto: "P00052",
        "Nº Pedido": "41241",
      }),
    ).toEqual([
      { label: "Número do pedido", value: "41241" },
      { label: "Produto", value: "P00052" },
    ]);
  });

  it("summarizes a customers row in the order of the summary, not of the row", () => {
    expect(
      rowSummaryFor("Clientes - Comercial.xlsx", {
        "Cód.": "C0098",
        "Razão Social": "Construtora Floresta ME",
      }),
    ).toEqual([
      { label: "Razão social", value: "Construtora Floresta ME" },
      { label: "Código do cliente", value: "C0098" },
    ]);
  });

  it("leaves out an empty, blank or null field", () => {
    expect(
      rowSummaryFor("titulos.csv", { id_titulo: "894362", valor: "  " }),
    ).toEqual([{ label: "Título", value: "894362" }]);
    expect(
      rowSummaryFor("titulos.csv", { id_titulo: null, valor: "1" }),
    ).toEqual([{ label: "Valor original", value: "1" }]);
  });

  it("leaves out a missing column", () => {
    expect(rowSummaryFor("titulos.csv", { id_titulo: "1" })).toEqual([
      { label: "Título", value: "1" },
    ]);
  });

  it("returns nothing when no field remains or the file is unknown", () => {
    expect(rowSummaryFor("titulos.csv", { id_cliente: "C1" })).toEqual([]);
    expect(rowSummaryFor("novos-clientes.csv", { id_titulo: "1" })).toEqual([]);
  });

  it("keeps values exactly as received", () => {
    expect(rowSummaryFor("titulos.csv", { valor: " 1.250,00 " })).toEqual([
      { label: "Valor original", value: " 1.250,00 " },
    ]);
  });
});
