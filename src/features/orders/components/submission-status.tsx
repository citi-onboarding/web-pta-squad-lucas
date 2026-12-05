import { Link } from "react-router-dom";

import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { notEditableReason } from "../lib/failures";
import { formatCents, formatSignedCents, shortId } from "../lib/format";
import type { Submission } from "../types/submission";
import { retryNote, uncertainMessage } from "./refusal-notice";
import { StatusChip } from "./status-chip";
import { button, failure, title } from "./styles";

function Accepted({ submission }: { submission: Submission }) {
  const { erpOrderNumber, erpTotalCents, reviewedTotalCents } = submission;
  const differs =
    submission.erpPriceDiffers ||
    (erpTotalCents !== null && erpTotalCents !== reviewedTotalCents);

  return (
    <>
      <p className="font-medium">
        {erpOrderNumber === null
          ? "Pedido enviado ao ERP."
          : `Pedido enviado ao ERP com o número ${erpOrderNumber}.`}
      </p>
      {erpTotalCents === null ? null : (
        <p className="mt-3">Total final no ERP: {formatCents(erpTotalCents)}</p>
      )}
      {differs ? (
        <div className="mt-3">
          <p className="font-medium">
            Há divergência de preços entre a revisão e o ERP.
          </p>
          <ul>
            <li>Total revisado: {formatCents(reviewedTotalCents)}</li>
            {erpTotalCents === null ? null : (
              <li>
                Diferença:{" "}
                {formatSignedCents(erpTotalCents - reviewedTotalCents)}
              </li>
            )}
          </ul>
        </div>
      ) : null}
    </>
  );
}

function Outcome({ submission }: { submission: Submission }) {
  const { status, nextAction } = submission;

  if (status === "SENT_TO_ERP") {
    return <Accepted submission={submission} />;
  }

  if (status !== "SENDING" && status !== "SEND_ERROR") {
    return (
      <p className={failure} role="alert">
        {notEditableReason}
      </p>
    );
  }

  // An available recovery means the send stopped, whatever the status says.
  if (nextAction === "reconcile") {
    return <p className={failure}>{uncertainMessage}</p>;
  }

  if (nextAction === "retry-send") {
    return <p className={failure}>{retryNote}</p>;
  }

  if (status === "SENDING") {
    return <p>Enviando ao ERP…</p>;
  }

  // A recovery of a send error is running.
  return nextAction === "wait" ? <p>Consultando o ERP…</p> : null;
}

type SubmissionStatusProps = {
  submission: Submission;
  // A recovery action is running.
  pending: boolean;
  // The latest status read failed.
  stale: boolean;
  // The latest recovery failed before it reached a submission outcome.
  error: Error | null;
  onRecover: () => void;
  onRefresh: () => void;
};

export function SubmissionStatus({
  submission,
  pending,
  stale,
  error,
  onRecover,
  onRefresh,
}: SubmissionStatusProps) {
  const recoverable =
    submission.nextAction === "retry-send" ||
    submission.nextAction === "reconcile";

  return (
    <div>
      <h1 className={title}>Pedido {shortId(submission.orderId)}</h1>
      <div aria-live="polite" className="mt-4">
        <StatusChip pending={pending} submission={submission} />
        {pending ? (
          <p>
            {submission.nextAction === "reconcile"
              ? "Consultando o ERP…"
              : "Enviando ao ERP…"}
          </p>
        ) : (
          <Outcome submission={submission} />
        )}
        {!pending && error ? (
          <div className={`mt-3 ${failure}`} role="alert">
            <p>Não foi possível concluir a nova tentativa.</p>
            <p>{getFailureReason(error)}</p>
          </div>
        ) : null}
      </div>
      {!pending && recoverable ? (
        <button className={`${button} mt-3`} onClick={onRecover} type="button">
          Tentar de novo
        </button>
      ) : null}
      {stale ? (
        <div className="mt-3" role="alert">
          <p className={failure}>Não foi possível atualizar a situação.</p>
          <button
            className={`${button} mt-2`}
            onClick={onRefresh}
            type="button"
          >
            Consultar situação
          </button>
        </div>
      ) : null}
      <Link className="mt-4 block underline" to="/clientes">
        Voltar aos clientes
      </Link>
    </div>
  );
}
