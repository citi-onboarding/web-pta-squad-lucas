import type { CSSProperties, ReactNode } from "react";

import { WarningIcon } from "./proposal-icons";
import {
  cardHeader,
  cardTitle,
  entrance,
  proposalCard,
} from "./proposal-styles";

// ".wbox": the card of what a person must check, under a flat strip with an
// amber picture: the warnings of a contract, the alerts of an order draft.
export function ProposalWarningsCard({
  titleId,
  children,
}: {
  // Names the list of the card.
  titleId: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`${proposalCard} ${entrance}`}
      style={{ "--proposal-stagger-index": 2 } as CSSProperties}
    >
      <div className={cardHeader}>
        <WarningIcon className="text-brand-amber" size={20} />
        <h3 className={cardTitle} id={titleId}>
          Avisos para conferir
        </h3>
      </div>
      <div className="text-ink-soft px-3.5 py-3 text-[13px] leading-normal">
        {children}
      </div>
    </div>
  );
}

// The list of the card, named by its title.
export const warningsList = "flex list-disc flex-col gap-[3px] pl-[18px]";
