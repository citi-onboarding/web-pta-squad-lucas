// An empty cell of the spreadsheet.
function displayValue(value: string | null) {
  return value === null || value.trim() === "" ? "—" : value;
}

// Every column of the spreadsheet row, in the order received, unchanged.
export function OriginalRowTable({
  row,
}: {
  row: Record<string, string | null> | null;
}) {
  if (row === null || Object.keys(row).length === 0) {
    return (
      <p className="text-text-secondary mt-4 text-sm">
        Linha original não registrada nesta carga.
      </p>
    );
  }

  return (
    <section className="mt-5">
      <h4 className="text-brand-navy text-sm font-semibold">
        Dados da linha original
      </h4>
      <div className="border-border-default mt-2 overflow-hidden rounded-lg border">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="bg-surface-table-head text-text-secondary border-border-default border-b text-xs">
            <tr>
              <th className="w-2/5 px-3 py-2 font-semibold" scope="col">
                Campo de origem
              </th>
              <th className="px-3 py-2 font-semibold" scope="col">
                Valor
              </th>
            </tr>
          </thead>
          <tbody className="divide-border-default divide-y">
            {Object.entries(row).map(([column, value]) => (
              <tr className="even:bg-surface-muted" key={column}>
                <th
                  className="text-text-secondary px-3 py-1.5 align-baseline text-xs font-normal break-words"
                  scope="row"
                >
                  {column}
                </th>
                <td className="text-brand-navy px-3 py-1.5 align-baseline font-medium break-words">
                  {displayValue(value)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-text-secondary mt-2 text-xs">
        Valores originais do arquivo de origem, preservados para auditoria.
      </p>
    </section>
  );
}
