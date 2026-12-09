// The elements that describe a value: its document texts, then its
// amendments and warnings. The "ver completo" control stands between them,
// outside the description.
export function notesDescription(id: string) {
  return `${id}-texts ${id}-more`;
}
