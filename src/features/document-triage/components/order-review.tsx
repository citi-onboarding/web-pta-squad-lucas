import { useId } from "react";

import {
  buildOrderReview,
  chooseCandidate,
  confirmSum,
  unconfirmSum,
} from "../lib/order-review";
import type { ReviewState } from "../lib/order-review";
import type { OpenRequest, OrderProposal, TriageResult } from "../types/triage";
import { DraftItems } from "./draft-items";
import { OpenDraftButton } from "./open-draft-button";
import { ReviewAlerts } from "./review-alerts";
import { ReviewLine } from "./review-line";

type Props = {
  proposal: OrderProposal;
  customer: TriageResult["customer"];
  chosenCustomerId: string | null;
  state: ReviewState;
  onStateChange: (state: ReviewState) => void;
  onOpen: (request: OpenRequest) => void;
  isOpening: boolean;
  openFailure: string | null;
};

export function OrderReview({
  proposal,
  customer,
  chosenCustomerId,
  state,
  onStateChange,
  onOpen,
  isOpening,
  openFailure,
}: Props) {
  const titleId = useId();
  const groupName = useId();
  const review = buildOrderReview({
    proposal,
    customer,
    chosenCustomerId,
    state,
  });
  const leftOutStatus = new Map(
    review.leftOut.map(({ lineNumber, status }) => [lineNumber, status]),
  );

  return (
    <section aria-labelledby={titleId} className="mt-6">
      <h2 className="text-lg font-semibold" id={titleId}>
        Rascunho do pedido
      </h2>
      <p className="text-sm">
        O agente apenas propõe. Nada foi salvo. O pedido só é enviado ao ERP
        pela montagem.
      </p>

      <ul aria-label="Linhas do documento" className="mt-2 list-none pl-0">
        {proposal.lines.map((line, index) => (
          <ReviewLine
            chosenProductId={state.choices[index]}
            groupName={`${groupName}-${index}`}
            inDraft={!leftOutStatus.has(index + 1)}
            key={index}
            line={line}
            lineNumber={index + 1}
            onChoose={(productId) =>
              onStateChange(chooseCandidate(state, proposal, index, productId))
            }
            status={leftOutStatus.get(index + 1) ?? "linked"}
          />
        ))}
      </ul>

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
      <ReviewAlerts alerts={review.alerts} notice={review.alertsNotice} />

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
