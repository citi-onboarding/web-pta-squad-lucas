// The source name of each spreadsheet the load reads (design D12). Presentation
// only: the API keeps sending file names.
const SOURCE_NAMES = new Map([
  ["Clientes - Comercial.xlsx", "Clientes"],
  ["Pedidos 2025-2026 - Comercial.xlsx", "Pedidos"],
  ["titulos.csv", "Títulos"],
]);

// `null` for a file the load does not know: it is then named by its file name.
export function sourceNameFor(sourceFile: string): string | null {
  return SOURCE_NAMES.get(sourceFile) ?? null;
}
