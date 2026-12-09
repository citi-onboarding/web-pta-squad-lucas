// One line for the input and one for the output, as the table shows them.
export function getTokenLines(inputTokens: number, outputTokens: number) {
  return [
    `${inputTokens.toLocaleString("pt-BR")} entrada`,
    `${outputTokens.toLocaleString("pt-BR")} saída`,
  ] as const;
}

// Both on one line, as a card shows them.
export function formatTokens(inputTokens: number, outputTokens: number) {
  return getTokenLines(inputTokens, outputTokens).join(" · ");
}
