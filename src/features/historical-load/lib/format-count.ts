const countFormat = new Intl.NumberFormat("pt-BR");

// A count with "." between thousands, as in 8.313.
export function formatCount(count: number) {
  return countFormat.format(count);
}

// The detail under "Carregadas".
export function formatCorrected(correctedCount: number) {
  return correctedCount === 0
    ? "Nenhuma com correção"
    : `${formatCount(correctedCount)} com correção`;
}
