import type { ReactNode } from "react";

import { SectionHeader } from "@/shared/components/section-header";

import { formatCents } from "../lib/format";
import { useChangeFeedback } from "../lib/use-change-feedback";
import type { CreditBlock, CreditBreakdown, Draft } from "../types/order";
import { AnimatedCents } from "./animated-cents";
import { CreditMeterBar } from "./credit-meter";
import { Spinner } from "./notice";
import { primaryButton } from "./styles";

const blockedStatus = {
  BLOCKED: "bloqueado",
  INACTIVE: "inativo",
  PROSPECT: "em prospecção",
} as const;

type DraftSummaryProps = {
  draft: Draft;
  // The limit and what is committed, when the customer's card could be read.
  breakdown: CreditBreakdown | undefined;
  // The block the current ERP data raised for this saved draft.
  block: CreditBlock | null;
  sending: boolean;
  // The send action: null when it cannot start, with the reason in words.
  sendLabel: string;
  canSend: boolean;
  disabledReason: string | null;
  onSend: () => void;
  // Submission progress and results, announced with the credit decision.
  children: ReactNode;
};

function CreditVerdict({
  draft,
  block,
}: {
  draft: Draft;
  block: CreditBlock | null;
}) {
  // The server decides; the summary only words the decision.
  const decision = block ?? draft.creditDecision;

  if (decision.kind === "allowed") {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">
        <p className="font-semibold">Crédito liberado</p>
        <p>O total cabe no crédito disponível.</p>
      </div>
    );
  }

  return (
    <div
      className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
      role={block ? "alert" : undefined}
    >
      {decision.kind === "customer-not-active" ? (
        <>
          <p className="font-semibold">Crédito não liberado</p>
          <p>
            {block
              ? `Envio bloqueado: cliente ${blockedStatus[decision.customerStatus]}.`
              : `Pedido bloqueado: cliente ${blockedStatus[decision.customerStatus]}.`}
          </p>
        </>
      ) : (
        <>
          <p className="font-semibold">Crédito insuficiente</p>
          <p>
            {block
              ? "Envio bloqueado: o total excede o limite disponível."
              : `Pedido bloqueado: o total excede o crédito disponível em ${formatCents(decision.excessCents)}.`}
          </p>
          <p className="mt-1 font-semibold tabular-nums">
            Excedente: {formatCents(decision.excessCents)}
          </p>
        </>
      )}
    </div>
  );
}

// "+ R$ 250,00" or "− R$ 250,00": only the size of the last change.
function formatDifference(cents: number) {
  return `${cents < 0 ? "−" : "+"} ${formatCents(Math.abs(cents))}`;
}

export function DraftSummary({
  draft,
  breakdown,
  block,
  sending,
  sendLabel,
  canSend,
  disabledReason,
  onSend,
  children,
}: DraftSummaryProps) {
  // The ERP limit of an amount block replaces the synchronized one.
  const insufficient = block?.kind === "insufficient-credit" ? block : null;
  const availableCents = insufficient
    ? insufficient.availableCreditCents
    : draft.availableCreditCents;
  const totalCents = insufficient ? insufficient.totalCents : draft.totalCents;
  const notActive =
    (block ?? draft.creditDecision).kind === "customer-not-active";
  const projectedCents = availableCents - totalCents;
  const difference = useChangeFeedback(draft.totalCents, 1500);

  return (
    <section
      aria-labelledby="summary-title"
      className="border-border-default bg-surface-card overflow-hidden rounded-lg border lg:sticky lg:top-6"
    >
      <SectionHeader
        icon="wallet"
        title="Resumo do pedido"
        titleId="summary-title"
      />
      <div className="space-y-4 p-4">
        <div className="relative">
          <dl>
            <dt className="text-text-secondary text-sm">Total do pedido</dt>
            <dd className="text-brand-navy mt-1 text-[32px] leading-10 font-semibold tabular-nums">
              <AnimatedCents cents={draft.totalCents} />
            </dd>
          </dl>
          {/* Reserved room: the difference appears and fades without moving
              anything around it. */}
          <span
            aria-hidden="true"
            className="order-delta absolute top-0 right-0 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900 tabular-nums"
            data-visible={difference !== null && difference !== 0}
          >
            {difference ? formatDifference(difference) : "\u00a0"}
          </span>
        </div>

        <dl className="border-border-default divide-border-default divide-y rounded-lg border text-sm">
          <div className="flex items-baseline justify-between gap-3 px-3 py-2">
            <dt className="text-text-secondary">Limite de crédito</dt>
            <dd className="font-semibold tabular-nums">
              {breakdown ? (
                formatCents(breakdown.limitCents)
              ) : (
                <span className="text-text-muted text-xs font-normal">
                  indisponível agora
                </span>
              )}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3 px-3 py-2">
            <dt className="text-text-secondary">Crédito disponível atual</dt>
            <dd className="font-semibold tabular-nums">
              {formatCents(availableCents)}
            </dd>
          </div>
        </dl>

        {notActive ? null : (
          <>
            <CreditMeterBar
              availableCents={availableCents}
              limitCents={breakdown?.limitCents ?? null}
              openCents={breakdown?.openCents ?? 0}
              overdueCents={breakdown?.overdueCents ?? 0}
              totalCents={totalCents}
            />
            <div className="bg-surface-hover rounded-lg px-3 py-2.5">
              <dl className="flex items-baseline justify-between gap-3 text-sm">
                <dt className="text-text-secondary">
                  Crédito restante após o pedido
                </dt>
                <dd
                  className={`text-base font-semibold tabular-nums ${projectedCents < 0 ? "text-danger" : "text-brand-navy"}`}
                >
                  <AnimatedCents cents={projectedCents} />
                </dd>
              </dl>
              <p className="text-text-secondary mt-0.5 text-xs">
                Projeção deste pedido: não reserva crédito nem atualiza o ERP.
              </p>
            </div>
          </>
        )}

        <div aria-live="polite" className="space-y-3">
          <CreditVerdict block={block} draft={draft} />
          {children}
        </div>

        <div>
          <button
            aria-disabled={!canSend || undefined}
            className={`${primaryButton} w-full`}
            onClick={canSend ? onSend : undefined}
            type="button"
          >
            {sending ? <Spinner /> : null}
            {sendLabel}
          </button>
          {!canSend && disabledReason ? (
            <p className="text-text-secondary mt-2 text-xs">{disabledReason}</p>
          ) : null}
          <p className="text-text-muted mt-2 text-xs">
            O crédito será conferido novamente no momento do envio.
          </p>
        </div>
      </div>
    </section>
  );
}
