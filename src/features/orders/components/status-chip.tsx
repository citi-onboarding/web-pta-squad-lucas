import type { Submission } from "../types/submission";
import { failure } from "./styles";

const chipTones = {
  Enviando: "text-zinc-800 dark:text-zinc-200",
  "Enviado ao ERP": "text-green-900 dark:text-green-200",
  "Erro de envio": failure,
} as const;

type ChipLabel = keyof typeof chipTones;

// An in-progress order whose recovery is available has stopped sending.
function chipLabel(submission: Submission, pending: boolean): ChipLabel | null {
  if (pending || submission.nextAction === "wait") {
    return "Enviando";
  }

  if (submission.status === "SENT_TO_ERP") {
    return "Enviado ao ERP";
  }

  return submission.status === "SEND_ERROR" || submission.status === "SENDING"
    ? "Erro de envio"
    : null;
}

// The status is its text; the border and color only reinforce it.
export function Chip({ label }: { label: ChipLabel }) {
  return (
    <p className="mb-2">
      <span
        className={`inline-block rounded-full border border-current px-3 py-0.5 text-sm font-medium ${chipTones[label]}`}
      >
        {label}
      </span>
    </p>
  );
}

export function StatusChip({
  submission,
  pending,
}: {
  submission: Submission;
  pending: boolean;
}) {
  const label = chipLabel(submission, pending);

  return label ? <Chip label={label} /> : null;
}
