import type { ValueState } from "../lib/proposal-marks";

// The look of the contract proposal, copied from the prototype's CSS (design
// D16, D19, D20). Every color, shadow, radius, and timing is a token of
// globals.css.

// The focus outline of every control of the contract proposal (design D16).
export const focusRing =
  "focus-visible:outline-foreground focus-visible:outline-2 focus-visible:outline-offset-2";

// The same outline, in amber, on the navy surfaces.
export const focusRingOnNavy =
  "focus-visible:outline-brand-amber focus-visible:outline-2 focus-visible:outline-offset-2";

const quickColors =
  "motion-safe:transition-[border-color,box-shadow,background-color] motion-safe:duration-(--proposal-duration-quick)";

// Leaves room for the save button when the browser scrolls a field into view.
export const besideSaveBar = "scroll-mt-4 scroll-mb-24";

// ".inp": a text control.
export const textInput = `block w-full min-w-0 min-h-[42px] rounded-proposal-control border border-proposal-border-input bg-white px-[11px] py-2 text-sm leading-[1.4] text-foreground ${besideSaveBar} ${quickColors} hover:border-foreground read-only:bg-proposal-surface-inset aria-invalid:border-danger aria-invalid:shadow-proposal-error-ring ${focusRing}`;

// ".inp.big.mono": the number and the dates.
export const bigMonoInput =
  "min-h-[46px] font-mono text-xl leading-[1.2] font-semibold";

// ".inp.big.sans": the minimum monthly volume.
export const bigSansInput =
  "min-h-[46px] text-xl leading-[1.2] font-semibold tabular-nums";

// ".kv": a key value shown as text.
export const keyDay =
  "font-mono text-xl leading-[1.2] font-bold [overflow-wrap:anywhere]";

// ".kv.sansv": the minimum monthly volume shown as text.
export const keyValue =
  "text-xl leading-[1.2] font-semibold tabular-nums [overflow-wrap:anywhere]";

// ".rv": any other value shown as text.
export const plainValue = "text-sm [overflow-wrap:anywhere]";

// A label beside the marks, which float at the right: it goes under them
// rather than break, as the prototype's wrapping row does.
const besideMarks = "flow-root w-max max-w-full";

// ".lb": the label of a value.
export const fieldLabel = `${besideMarks} text-[13.5px] leading-[1.35] font-semibold`;

// ".lbk": the small capital label of a key value.
export const capsLabel = `${besideMarks} text-muted text-[11px] leading-[1.3] font-bold tracking-[0.07em] uppercase`;

// ".hint".
export const hintText = "text-ink-soft mb-1.5 text-xs";

// ".nts": what the document says, under a value.
export const notesList =
  "text-ink-soft mt-2 flex flex-col gap-0.5 text-[12.5px] leading-[1.45]";
export const noteIcon = "text-muted mt-0.5";

const lineBox =
  "rounded-proposal-control mt-2 flex items-start gap-2 border px-2.5 py-[7px] text-[12.5px] leading-[1.45]";

// ".wb": the warning of one value, in the cool check tone, never amber.
export const warningNote = `${lineBox} border-proposal-check-line bg-proposal-check-soft text-foreground`;
export const warningNoteIcon = "text-proposal-attention-ink mt-px";

// ".eb": the error of one value.
export const errorNote = `${lineBox} border-proposal-error-line text-danger bg-white font-semibold`;

// ".wbox": the warnings of the proposal.
export const warningBox =
  "border-proposal-attention-line bg-proposal-attention-soft rounded-proposal-card flex gap-3 border px-3.5 py-3 text-[13px] leading-normal";

// The general message above the save button.
export const errorBox =
  "text-danger bg-danger-soft border-proposal-error-line rounded-proposal-control border px-2.5 py-2";

export const attentionBox =
  "text-proposal-attention-ink bg-proposal-attention-soft border-proposal-attention-line rounded-proposal-control border px-2.5 py-2";

// ".save": the amber save button.
export const saveButton = `bg-brand-amber text-foreground shadow-proposal-raised rounded-proposal-control pointer-events-auto inline-flex min-h-11 cursor-pointer items-center gap-2 px-[18px] text-[14.5px] leading-none font-extrabold aria-disabled:cursor-progress aria-disabled:opacity-75 ${focusRing}`;

// ".btn": the buttons of the dialog.
const dialogButton = `rounded-proposal-control inline-flex min-h-11 items-center border px-4 text-sm leading-none font-bold ${quickColors} ${focusRing}`;
export const keepButton = `${dialogButton} border-brand-navy bg-brand-navy text-white hover:bg-proposal-navy-deep`;
export const discardButton = `${dialogButton} border-danger text-danger hover:bg-danger-soft bg-white`;

export const secondaryButton = `border-proposal-border-input text-foreground rounded-proposal-control border bg-white px-4 py-2 font-medium ${quickColors} hover:bg-proposal-surface-inset ${focusRing}`;

// ".more": "ver completo".
export const linkButton = `text-proposal-link rounded-proposal-tag mt-1 inline-flex cursor-pointer items-center gap-1 py-0.5 text-[12.5px] leading-[1.3] font-semibold underline underline-offset-2 ${focusRing}`;

// ".fc": the surface of a value, by its state.
const cardBase = `relative min-w-0 flow-root rounded-proposal-card border p-3 ${quickColors} *:relative *:z-1`;

export const valueCard: Record<ValueState, string> = {
  default: `${cardBase} border-line bg-proposal-surface-card shadow-proposal-card`,
  attention: `${cardBase} border-proposal-check-line bg-proposal-check-tint shadow-proposal-card`,
  // A soft flash fades once, behind the content.
  changed: `${cardBase} border-proposal-changed bg-proposal-surface-card shadow-proposal-changed-ring after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-proposal-changed-soft after:opacity-0 after:content-[''] motion-safe:after:animate-proposal-flash`,
  error: `${cardBase} border-danger bg-danger-soft shadow-proposal-card`,
};

// ".lab": a small capital title.
export const smallTitle =
  "text-muted text-[11.5px] leading-[1.3] font-bold tracking-[0.08em] uppercase";

// Where each part of the proposal enters, one after another.
export const entrance = "motion-safe:animate-proposal-rise";
