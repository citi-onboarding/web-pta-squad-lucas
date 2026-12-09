// The mark of a value that differs from the proposal, at the top right of its
// card, outside its label and its description: a colored word, no dot, no
// outline, no fill.
export function ProposalValueMarks({ changed = false }: { changed?: boolean }) {
  if (!changed) {
    return null;
  }

  return (
    <p className="float-right mb-1.5 ml-2">
      <span
        className="text-proposal-changed motion-safe:animate-proposal-mark inline-block text-[11.5px] leading-[1.3] font-bold whitespace-nowrap"
        data-mark="changed"
      >
        Alterado
      </span>
    </p>
  );
}
