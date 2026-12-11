// The fields worth reading first in each known spreadsheet, by the exact
// column name of its header (`Nº` uses U+00BA, as in the spreadsheet).
const SUMMARY_FIELDS: Record<string, { label: string; column: string }[]> = {
  "Clientes - Comercial.xlsx": [
    { label: "Razão social", column: "Razão Social" },
    { label: "Código do cliente", column: "Cód." },
  ],
  "Pedidos 2025-2026 - Comercial.xlsx": [
    { label: "Número do pedido", column: "Nº Pedido" },
    { label: "Produto", column: "Produto" },
  ],
  "titulos.csv": [
    { label: "Título", column: "id_titulo" },
    { label: "Valor original", column: "valor" },
  ],
};

export type RowSummaryField = { label: string; value: string };

// The summary of a row, in the order of the table above, with each value as
// received. A field whose column is missing or empty is left out; an unknown
// file has no summary.
export function rowSummaryFor(
  sourceFile: string,
  row: Record<string, string | null>,
): RowSummaryField[] {
  return (SUMMARY_FIELDS[sourceFile] ?? []).flatMap(({ label, column }) => {
    const value = row[column];

    return value === undefined || value === null || value.trim() === ""
      ? []
      : [{ label, value }];
  });
}
