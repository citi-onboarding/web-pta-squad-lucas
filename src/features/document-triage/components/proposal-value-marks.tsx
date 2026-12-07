import type { ValueSource } from "../lib/proposal-marks";

// ".chip": a dot and a word, with no outline and no fill.
const mark =
  "inline-flex items-center gap-1.5 text-[11.5px] leading-[1.3] whitespace-nowrap";
const dot = "size-[7px] shrink-0 rounded-full";

const marks = {
  document: {
    text: "Do documento",
    word: `${mark} text-muted font-medium`,
    dot: `${dot} bg-proposal-document-mark`,
  },
  calculated: {
    text: "Calculado",
    word: `${mark} text-proposal-calculated font-bold`,
    dot: `${dot} bg-current`,
  },
  attention: {
    text: "Atenção",
    word: `${mark} text-proposal-attention-ink font-bold`,
    dot: `${dot} bg-brand-amber`,
  },
  changed: {
    text: "Alterado",
    word: `${mark} text-proposal-changed motion-safe:animate-proposal-mark font-bold`,
    dot: `${dot} bg-current`,
  },
} as const;

type MarkKey = keyof typeof marks;

function Mark({ kind }: { kind: MarkKey }) {
  return (
    <span className={marks[kind].word} data-mark={kind}>
      <i aria-hidden="true" className={marks[kind].dot} />
      {marks[kind].text}
    </span>
  );
}

type ProposalValueMarksProps = {
  source: ValueSource | null;
  attention: boolean;
  changed?: boolean;
};

// The marks of a value, at the top right of its card, outside its label and
// its description.
export function ProposalValueMarks({
  source,
  attention,
  changed = false,
}: ProposalValueMarksProps) {
  if (!source && !attention && !changed) {
    return null;
  }

  return (
    <p className="float-right mb-1.5 ml-2 flex flex-wrap justify-end gap-x-3 gap-y-1">
      {source ? <Mark kind={source} /> : null}
      {attention ? <Mark kind="attention" /> : null}
      {changed ? <Mark kind="changed" /> : null}
    </p>
  );
}
