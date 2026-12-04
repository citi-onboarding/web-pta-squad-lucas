import type { Submission } from "../types/submission";
import { failure } from "./styles";

const chipTones = {
  Enviando: "text-zinc-800 dark:text-zinc-200",
  "Enviado ao ERP": "text-green-900 dark:text-green-200",
  "Erro de envio": failure,
} as const;

function chipLabel(submission: Submission, pending: boolean) {
  if (
    pending ||
    submission.status === "SENDING" ||
    submission.nextAction === "wait"
  ) {
    return "Enviando";
  }

  if (submission.status === "SENT_TO_ERP") {
    return "Enviado ao ERP";
  }

  return submission.status === "SEND_ERROR" ? "Erro de envio" : null;
}

// The status is its text; the border and color only reinforce it.
export function StatusChip({
  submission,
  pending,
}: {
  submission: Submission;
  pending: boolean;
}) {
  const label = chipLabel(submission, pending);

  return label ? (
    <p className="mb-2">
      <span
        className={`inline-block rounded-full border border-current px-3 py-0.5 text-sm font-medium ${chipTones[label]}`}
      >
        {label}
      </span>
    </p>
  ) : null;
}
