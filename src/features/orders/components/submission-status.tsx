import type { ReactNode } from "react";

import { ErpCircuit } from "@/shared/components/erp-circuit";
import type { CircuitPhase } from "@/shared/components/erp-circuit";
import { SectionHeader } from "@/shared/components/section-header";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { notEditableReason } from "../lib/failures";
import { formatCents, formatSignedCents, shortId } from "../lib/format";
import type { Submission } from "../types/submission";
import { BackButton } from "./back-link";
import { Notice } from "./notice";
import { retryNote, uncertainMessage, uncertainNote } from "./refusal-notice";
import { outlineButton, panel, primaryButton, title } from "./styles";

function Accepted({ submission }: { submission: Submission }) {
  const { erpTotalCents, reviewedTotalCents } = submission;
  const differs =
    submission.erpPriceDiffers ||
    (erpTotalCents !== null && erpTotalCents !== reviewedTotalCents);

  return (
    <div className="space-y-4">
      {erpTotalCents === null ? null : (
        <dl className="border-border-default divide-border-default divide-y rounded-lg border text-sm">
          <div className="flex justify-between gap-3 px-3 py-2">
            <dt className="text-text-secondary">Total final no ERP</dt>
            <dd className="font-semibold tabular-nums">
              {formatCents(erpTotalCents)}
            </dd>
          </div>
        </dl>
      )}
      {differs ? (
        <Notice
          tone="warning"
          title="Há divergência de preços entre a revisão e o ERP."
        >
          <ul className="list-disc pl-5 tabular-nums">
            <li>Total revisado: {formatCents(reviewedTotalCents)}</li>
            {erpTotalCents === null ? null : (
              <li>
                Diferença:{" "}
                {formatSignedCents(erpTotalCents - reviewedTotalCents)}
              </li>
            )}
          </ul>
        </Notice>
      ) : null}
    </div>
  );
}

// The send stopped and only finance may resend the order it approved.
const financeResends = (submission: Submission) =>
  submission.financeApproved && stopped(submission);

const stopped = ({ nextAction }: Submission) =>
  nextAction === "retry-send" || nextAction === "reconcile";

const financeResendMessage =
  "Pedido aprovado pelo financeiro. O financeiro vai tentar o envio de novo.";

function Outcome({ submission }: { submission: Submission }) {
  const { status, nextAction } = submission;

  if (status === "SENT_TO_ERP") {
    return <Accepted submission={submission} />;
  }

  if (status !== "SENDING" && status !== "SEND_ERROR") {
    return (
      <Notice large tone="error" role="alert">
        <p>{notEditableReason}</p>
      </Notice>
    );
  }

  // Finance approved the order: only finance resends it.
  if (financeResends(submission)) {
    return (
      <Notice large tone="error" title="Erro de envio">
        <p>{financeResendMessage}</p>
      </Notice>
    );
  }

  // An available recovery means the send stopped, whatever the status says.
  if (nextAction === "reconcile") {
    return (
      <Notice large tone="error" title="Erro de envio">
        <p>{uncertainMessage}</p>
        <p>{uncertainNote}</p>
      </Notice>
    );
  }

  if (nextAction === "retry-send") {
    return (
      <Notice large tone="error" title="Erro de envio">
        <p>{retryNote}</p>
      </Notice>
    );
  }

  // Sending or consulting: the circuit above carries the message.
  return null;
}

type Scene = {
  phase: CircuitPhase;
  title: string;
  description?: ReactNode;
};

// What the circuit shows, from the state the backend reported. Statuses that
// are not about the send itself have no scene.
function sceneOf(
  submission: Submission | null,
  pending: boolean,
): Scene | null {
  if (!submission) {
    return {
      phase: "pending",
      title: "Enviando ao ERP",
      description: "Aguardando a confirmação do ERP.",
    };
  }

  const { status, nextAction, erpOrderNumber } = submission;
  const consulting =
    nextAction === "reconcile" ||
    (status === "SEND_ERROR" && nextAction === "wait");

  if (
    pending ||
    (status === "SENDING" &&
      nextAction !== "reconcile" &&
      nextAction !== "retry-send")
  ) {
    return consulting
      ? {
          phase: "pending",
          title: "Consultando o ERP",
          description: "Verificando se o pedido já foi registrado.",
        }
      : {
          phase: "pending",
          title: "Enviando ao ERP",
          description: "Aguardando a confirmação do ERP.",
        };
  }

  if (status === "SENT_TO_ERP") {
    return {
      phase: "confirmed",
      title: "Pedido registrado com sucesso",
      description:
        erpOrderNumber === null ? undefined : (
          <>
            Número no ERP{" "}
            <strong className="text-text-primary font-mono font-semibold tabular-nums">
              {erpOrderNumber}
            </strong>
          </>
        ),
    };
  }

  if (nextAction === "reconcile") {
    return { phase: "unknown", title: "Resultado ainda não confirmado" };
  }

  if (
    (status === "SEND_ERROR" || status === "SENDING") &&
    nextAction === "retry-send"
  ) {
    return { phase: "failed", title: "Envio não concluído" };
  }

  return consulting
    ? {
        phase: "pending",
        title: "Consultando o ERP",
        description: "Verificando se o pedido já foi registrado.",
      }
    : null;
}

type SubmissionStatusProps = {
  orderId: string;
  // Null while the first send is still open: nothing was answered yet.
  submission: Submission | null;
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
  orderId,
  submission,
  pending,
  stale,
  error,
  onRecover,
  onRefresh,
}: SubmissionStatusProps) {
  const recoverable =
    submission !== null && stopped(submission) && !submission.financeApproved;
  const scene = sceneOf(submission, pending);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <BackButton fallback="/clientes">Voltar</BackButton>
      <h1 className={title}>
        Pedido{" "}
        <span className="font-mono tabular-nums">{shortId(orderId)}</span>
      </h1>
      <section aria-labelledby="submission-title" className={panel}>
        <SectionHeader
          icon="fileCheck"
          title="Envio ao ERP"
          titleId="submission-title"
        />
        <div className="space-y-5 p-6 sm:p-10">
          <div aria-live="polite">
            {scene ? (
              <ErpCircuit
                description={scene.description}
                orderLabel={shortId(orderId)}
                phase={scene.phase}
                title={scene.title}
              />
            ) : null}
            {!pending && submission ? (
              <Outcome submission={submission} />
            ) : null}
          </div>
          {!pending && error && !(submission && financeResends(submission)) ? (
            <Notice
              tone="error"
              title="Não foi possível concluir a nova tentativa."
            >
              <p>{getFailureReason(error)}</p>
            </Notice>
          ) : null}
          {!pending && recoverable ? (
            <button className={primaryButton} onClick={onRecover} type="button">
              Tentar de novo
            </button>
          ) : null}
          {stale ? (
            <Notice tone="error" title="Não foi possível atualizar a situação.">
              <button
                className={`${outlineButton} mt-2`}
                onClick={onRefresh}
                type="button"
              >
                Consultar situação
              </button>
            </Notice>
          ) : null}
        </div>
      </section>
    </div>
  );
}
