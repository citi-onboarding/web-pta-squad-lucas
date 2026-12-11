import type { ValueState } from "../lib/proposal-marks";

// The look of the contract proposal, after the prototype's layout (design
// D16, D19, D20), on the theme tokens of the frame so that it follows the dark
// theme. Every color, shadow, radius, and timing is a token of globals.css.
// One sans font throughout: digits line up with tabular-nums.

// The focus outline of every control of the contract proposal (design D16).
export const focusRing =
  "focus-visible:outline-focus focus-visible:outline-2 focus-visible:outline-offset-2";

// The same outline, in amber, on the navy bar.
export const focusRingOnNavy =
  "focus-visible:outline-brand-amber focus-visible:outline-2 focus-visible:outline-offset-2";

const quickColors =
  "motion-safe:transition-[border-color,box-shadow,background-color] motion-safe:duration-(--proposal-duration-quick)";

// Leaves room for the save button when the browser scrolls a field into view.
export const besideSaveBar = "scroll-mt-4 scroll-mb-24";

// ".inp": a text control.
export const textInput = `block w-full min-w-0 min-h-[42px] rounded-proposal-control border border-proposal-border-input bg-proposal-input px-[11px] py-2 text-sm leading-[1.4] text-proposal-ink ${besideSaveBar} ${quickColors} hover:border-proposal-ink read-only:bg-proposal-surface-inset aria-invalid:border-proposal-error aria-invalid:shadow-(--shadow-proposal-error-ring) ${focusRing}`;

// ".inp.big": the number, the dates, and the minimum monthly volume.
export const bigInput =
  "min-h-[46px] text-xl leading-[1.2] font-semibold tabular-nums";

// ".kv": a key value shown as text.
export const keyDay =
  "text-xl leading-[1.2] font-bold tabular-nums [overflow-wrap:anywhere]";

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
export const warningNote = `${lineBox} border-proposal-check-line bg-proposal-check-soft text-proposal-ink`;
export const warningNoteIcon = "text-proposal-attention-ink mt-px";

// ".eb": the error of one value.
export const errorNote = `${lineBox} border-proposal-error-line text-proposal-error bg-surface-card font-semibold`;

// A card of the proposal: a section, the warnings, the saved contract. On the
// card surface of the theme, raised when light.
export const proposalCard =
  "border-line bg-surface-card shadow-(--shadow-proposal-frame) rounded-proposal-frame mt-3.5 min-w-0 overflow-hidden border";

// The bar that opens a section or the saved contract: flat navy when light.
export const sectionHeader =
  "bg-proposal-bar border-proposal-bar-line text-proposal-bar-text flex w-full items-center gap-2.5 border-b px-3.5 py-2.5";

// The pale strip that opens the warnings, with its amber picture and title.
export const cardHeader =
  "bg-proposal-header border-line text-text-primary flex w-full items-center gap-2.5 border-b px-3.5 py-2.5";

// The title in that strip.
export const cardTitle =
  "min-w-0 flex-1 text-[14.5px] leading-[1.25] font-bold";

// The general message above the save button.
export const errorBox =
  "text-proposal-error bg-proposal-error-soft border-proposal-error-line rounded-proposal-control border px-2.5 py-2";

export const attentionBox =
  "text-proposal-attention-ink bg-proposal-attention-soft border-proposal-attention-line rounded-proposal-control border px-2.5 py-2";

// ".save": the amber save button.
export const saveButton = `bg-brand-amber text-proposal-on-amber shadow-(--shadow-proposal-raised) rounded-proposal-control pointer-events-auto inline-flex min-h-11 cursor-pointer items-center gap-2 px-[18px] text-[14.5px] leading-none font-extrabold aria-disabled:cursor-progress aria-disabled:opacity-75 ${focusRing}`;

// ".btn": the buttons of the dialog.
const dialogButton = `rounded-proposal-control inline-flex min-h-11 items-center border px-4 text-sm leading-none font-bold ${quickColors} ${focusRing}`;
export const keepButton = `${dialogButton} border-action bg-action text-white hover:bg-action-hover`;
export const discardButton = `${dialogButton} border-proposal-error text-proposal-error hover:bg-proposal-error-soft bg-surface-card`;

export const secondaryButton = `border-proposal-border-input text-proposal-ink rounded-proposal-control border bg-surface-card px-4 py-2 font-medium ${quickColors} hover:bg-proposal-surface-inset ${focusRing}`;

// ".more": "ver completo".
export const linkButton = `text-proposal-link rounded-proposal-tag mt-1 inline-flex cursor-pointer items-center gap-1 py-0.5 text-[12.5px] leading-[1.3] font-semibold underline underline-offset-2 ${focusRing}`;

// ".fc": the surface of a value, by its state.
const cardBase = `relative min-w-0 flow-root rounded-proposal-card border p-3 ${quickColors} *:relative *:z-1`;

export const valueCard: Record<ValueState, string> = {
  default: `${cardBase} border-line bg-proposal-surface-card shadow-(--shadow-proposal-card)`,
  attention: `${cardBase} border-proposal-check-line bg-proposal-check-tint shadow-(--shadow-proposal-card)`,
  // A soft flash fades once, behind the content.
  changed: `${cardBase} border-proposal-changed bg-proposal-surface-card shadow-(--shadow-proposal-changed-ring) after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-proposal-changed-soft after:opacity-0 after:content-[''] motion-safe:after:animate-proposal-flash`,
  error: `${cardBase} border-proposal-error bg-proposal-error-soft shadow-(--shadow-proposal-card)`,
};

// A radio or checkbox row of the order draft: the customer, the product of a
// line, and "Confirmo a soma". Navy edge and the selected surface once checked.
export const choiceRow = `rounded-proposal-control border-proposal-border-input bg-surface-card text-text-primary hover:border-proposal-ink has-checked:border-brand-navy has-checked:bg-surface-selected has-disabled:cursor-not-allowed has-disabled:opacity-60 mt-2 flex min-w-0 cursor-pointer items-start gap-2.5 border px-[11px] py-[9px] text-sm ${quickColors}`;

// The radio or checkbox in that row.
export const choiceControl = `accent-brand-navy mt-[3px] size-4 shrink-0 ${focusRing}`;

// The label at the left of a card of the order draft, and its state at the
// right, in words and color, never with a dot.
export const rowLabel =
  "text-[13.5px] leading-[1.35] font-semibold [overflow-wrap:anywhere]";
export const stateRow =
  "flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5";
export const stateWord =
  "inline-block text-[11.5px] leading-[1.3] font-bold first-letter:uppercase";

// A value set inside its card, such as the product linked to a line.
export const insetBox =
  "bg-proposal-surface-inset rounded-proposal-control mt-2.5 px-3 py-2";

// The look of the open action while it cannot be used; while it works it
// keeps the amber, dimmed, as "Salvar contrato" does.
export const unavailableButton =
  "disabled:cursor-not-allowed disabled:border disabled:border-line disabled:bg-surface-track disabled:text-text-muted disabled:shadow-none";

// ".lab": a small capital title.
export const smallTitle =
  "text-muted text-[11.5px] leading-[1.3] font-bold tracking-[0.08em] uppercase";

// Where each part of the proposal enters, one after another.
export const entrance = "motion-safe:animate-proposal-rise";
