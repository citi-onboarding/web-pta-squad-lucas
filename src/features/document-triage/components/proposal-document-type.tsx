import { useId, useState } from "react";
import type { CSSProperties } from "react";

import { classificationLabels } from "../lib/classification-labels";
import { LONG_TEXTS_LENGTH } from "../lib/long-texts";
import type { TriageResult } from "../types/triage";
import { entrance, linkButton, smallTitle } from "./proposal-styles";

export const PROPOSAL_NOTICE =
  "Esta é uma proposta para você conferir. Nada foi salvo.";

// ".tipo": the type of the document, right under the summary of a proposal,
// with the reason shortened to two lines when long.
export function ProposalDocumentType({
  result,
  showsNotice,
}: {
  result: TriageResult;
  showsNotice: boolean;
}) {
  const reasonId = useId();
  const isLong = result.reason.length > LONG_TEXTS_LENGTH;
  const [isExpanded, setExpanded] = useState(false);

  return (
    <section
      className={`mt-3.5 ${entrance}`}
      style={{ "--proposal-stagger-index": 1 } as CSSProperties}
    >
      <h2 className={smallTitle}>Tipo de documento</h2>
      <p className="mt-1 text-[17px] leading-[1.3] font-bold">
        {classificationLabels[result.classification]}
      </p>
      <p
        className={`text-ink-soft mt-1 text-[13px] ${isLong && !isExpanded ? "line-clamp-2" : ""}`}
        id={reasonId}
      >
        {result.reason}
      </p>
      {isLong ? (
        <button
          aria-controls={reasonId}
          aria-expanded={isExpanded}
          className={linkButton}
          onClick={() => setExpanded((current) => !current)}
          type="button"
        >
          {isExpanded ? "ver menos" : "ver completo"}
        </button>
      ) : null}
      {showsNotice ? (
        <p className="text-ink-soft mt-1 text-[13px]">{PROPOSAL_NOTICE}</p>
      ) : null}
    </section>
  );
}
