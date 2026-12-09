// The eight columns of the history, in order. The table names them in its
// header row and a card repeats the last six beside their values.
export const runColumns = [
  "Data e hora",
  "Resultado",
  "Documento",
  "Custo estimado",
  "Duração",
  "Tokens",
  "Ferramentas chamadas",
  "Ferramentas recusadas",
] as const;

export type RunColumn = (typeof runColumns)[number];
