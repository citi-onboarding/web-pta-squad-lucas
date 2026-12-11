import { useId } from "react";
import type { ReactNode } from "react";

import { ErpCircuit } from "@/shared/components/erp-circuit";
import type { CircuitPhase } from "@/shared/components/erp-circuit";
import { SectionHeader } from "@/shared/components/section-header";
import { formatCents } from "@/shared/lib/format-cents";

import { approvalText } from "../lib/finance-texts";
import { canRetrySend } from "../lib/send-recovery";
import type { ApprovalResult, FinanceQueueEntry } from "../types/finance-queue";

type Scene = { phase: CircuitPhase; title: string; description: ReactNode };

// The same circuit the seller sees when sending, driven by the approval's
// answer: null while the request is open.
function sceneOf(result: ApprovalResult | null): Scene {
  if (!result) {
    return {
      phase: "pending",
      title: "Enviando ao ERP",
      description: "Aguardando a confirmação do ERP.",
    };
  }
  if (result.status === "SENT_TO_ERP") {
    return {
      phase: "confirmed",
      title: "Pedido registrado com sucesso",
      description:
        result.erpOrderNumber === null ? (
          "Pedido aprovado e enviado ao ERP."
        ) : (
          <>
            Número no ERP{" "}
            <strong className="text-text-primary font-mono font-semibold tabular-nums">
              {result.erpOrderNumber}
            </strong>
          </>
        ),
    };
  }
  if (result.status === "DRAFT") {
    return {
      phase: "failed",
      title: "Envio recusado pelo ERP",
      description: approvalText(result),
    };
  }

  return {
    phase: "unknown",
    title: "Resultado ainda não confirmado",
    description: approvalText(result),
  };
}

const backButton =
  "inline-flex min-h-10 items-center justify-center rounded-lg bg-action px-4 text-sm font-semibold text-white transition-colors hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy";

export function ApprovalSend({
  order,
  result,
  onBack,
  onRetry,
}: {
  order: FinanceQueueEntry;
  result: ApprovalResult | null;
  onBack: () => void;
  onRetry: () => void;
}) {
  const titleId = useId();
  const scene = sceneOf(result);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <h1 className="text-brand-navy text-3xl font-semibold tracking-tight break-words">
        Pedido de {order.customer.name}
      </h1>
      <section
        aria-labelledby={titleId}
        className="border-border-default bg-surface-card overflow-hidden rounded-lg border"
      >
        <SectionHeader
          aside={formatCents(order.totalCents)}
          icon="fileCheck"
          title="Envio ao ERP"
          titleId={titleId}
        />
        <div className="space-y-5 p-6 sm:p-10">
          <div aria-live="polite">
            <ErpCircuit
              description={scene.description}
              orderLabel={order.customer.erpId}
              phase={scene.phase}
              title={scene.title}
            />
          </div>
          {result ? (
            <div className="flex flex-wrap gap-3">
              {canRetrySend(result) ? (
                <button className={backButton} onClick={onRetry} type="button">
                  Tentar de novo
                </button>
              ) : null}
              <button className={backButton} onClick={onBack} type="button">
                Voltar à fila
              </button>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
