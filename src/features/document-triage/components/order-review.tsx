import { useId } from "react";

import {
  buildOrderReview,
  chooseCandidate,
  confirmSum,
  unconfirmSum,
} from "../lib/order-review";
import type { ReviewState } from "../lib/order-review";
import { linkedLinesText } from "../lib/order-review-labels";
import type { OpenRequest, OrderProposal, TriageResult } from "../types/triage";
import { DraftItems } from "./draft-items";
import { OpenDraftButton } from "./open-draft-button";
import { OrderCustomer } from "./order-customer";
import { ProposalNotes, ProposalSteps } from "./proposal-closing";
import { ProposalDocumentType } from "./proposal-document-type";
import { CardSection } from "./proposal-section";
import {
  CheckNote,
  SummaryBanner,
  SummaryCustomerCodes,
  summaryDetail,
  summaryHeadline,
} from "./proposal-summary";
import { ReviewAlerts } from "./review-alerts";
import { ReviewLine } from "./review-line";

type Decision = TriageResult["customer"];

// The customer once known: confirmed by CNPJ, or chosen on this screen.
function knownCustomer(decision: Decision, chosenId: string | null) {
  if (decision.outcome === "confirmed") return decision.match;

  return decision.options.find((option) => option.id === chosenId) ?? null;
}

// ".banner" of the order draft: the customer, the check note, and how many
// lines reached the catalog.
function OrderSummary({
  headingId,
  decision,
  chosenId,
  linkedLines,
  totalLines,
}: {
  headingId: string;
  decision: Decision;
  chosenId: string | null;
  linkedLines: number;
  totalLines: number;
}) {
  const customer = knownCustomer(decision, chosenId);

  return (
    <SummaryBanner
      headingId={headingId}
      notes={
        <>
          <CheckNote />
          {customer ? (
            <p className="text-[12.5px] tabular-nums">
              {linkedLinesText(linkedLines, totalLines)}
            </p>
          ) : null}
        </>
      }
      title="Rascunho do pedido"
    >
      {customer ? (
        <>
          <p className={summaryHeadline}>{customer.name}</p>
          <SummaryCustomerCodes customer={customer} />
        </>
      ) : decision.outcome === "not_found" ? (
        <>
          <p className={summaryHeadline}>Cliente não encontrado</p>
          <p className={summaryDetail}>Sem correspondência</p>
        </>
      ) : (
        <>
          <p className={summaryHeadline}>Cliente a escolher</p>
          <p className={summaryDetail}>Sem correspondência automática</p>
        </>
      )}
    </SummaryBanner>
  );
}

type Props = {
  result: TriageResult;
  proposal: OrderProposal;
  chosenCustomerId: string | null;
  onChooseCustomer: (customerId: string) => void;
  state: ReviewState;
  onStateChange: (state: ReviewState) => void;
  onOpen: (request: OpenRequest) => void;
  isOpening: boolean;
  openFailure: string | null;
};

// The order draft of S3-02 in the review panel, in the order of the contract
// proposal: summary, type, alerts, customer, lines, items, notes, steps, and
// the open action. Nothing here is saved.
export function OrderReview({
  result,
  proposal,
  chosenCustomerId,
  onChooseCustomer,
  state,
  onStateChange,
  onOpen,
  isOpening,
  openFailure,
}: Props) {
  const headingId = useId();
  const linesTitleId = useId();
  const groupName = useId();
  const review = buildOrderReview({
    proposal,
    customer: result.customer,
    chosenCustomerId,
    state,
  });
  const leftOutStatus = new Map(
    review.leftOut.map(({ lineNumber, status }) => [lineNumber, status]),
  );

  return (
    <section aria-labelledby={headingId} className="text-text-primary min-w-0">
      <OrderSummary
        chosenId={chosenCustomerId}
        decision={result.customer}
        headingId={headingId}
        linkedLines={proposal.lines.length - review.leftOut.length}
        totalLines={proposal.lines.length}
      />
      <ProposalDocumentType result={result} showsNotice />
      <ReviewAlerts alerts={review.alerts} notice={review.alertsNotice} />
      <OrderCustomer
        chosenId={chosenCustomerId ?? undefined}
        decision={result.customer}
        onChoose={onChooseCustomer}
      />

      <CardSection
        index={4}
        picture="lines"
        title="Linhas do documento"
        titleId={linesTitleId}
      >
        <ul
          aria-labelledby={linesTitleId}
          className="flex list-none flex-col gap-2.5 pl-0"
        >
          {proposal.lines.map((line, index) => (
            <ReviewLine
              chosenProductId={state.choices[index]}
              groupName={`${groupName}-${index}`}
              inDraft={!leftOutStatus.has(index + 1)}
              key={index}
              line={line}
              lineNumber={index + 1}
              onChoose={(productId) =>
                onStateChange(
                  chooseCandidate(state, proposal, index, productId),
                )
              }
              status={leftOutStatus.get(index + 1) ?? "linked"}
            />
          ))}
        </ul>
      </CardSection>

      <DraftItems
        items={review.items}
        onConfirmChange={(productId, confirmed) =>
          onStateChange(
            confirmed
              ? confirmSum(state, productId)
              : unconfirmSum(state, productId),
          )
        }
      />

      <ProposalNotes notes={result.notes} staggerIndex={6} />
      <ProposalSteps staggerIndex={7} steps={result.steps} />

      <p className="text-ink-soft mt-3.5 text-right text-xs">
        O agente apenas propõe. Nada foi salvo. O pedido só é enviado ao ERP
        pela montagem.
      </p>
      <OpenDraftButton
        blocker={review.blocker}
        canOpen={review.canOpen}
        failure={openFailure}
        isOpening={isOpening}
        onOpen={() => {
          if (review.customerId) {
            onOpen({
              customerId: review.customerId,
              items: review.requestItems,
              pendingLines: review.leftOut,
            });
          }
        }}
      />
    </section>
  );
}
