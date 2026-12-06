import { useId } from "react";

import { documentTexts, notStated, warningTexts } from "../lib/proposal-texts";
import type { ProposalField } from "../lib/proposal-texts";
import type { ContractProposal } from "../types/contract-proposal";
import { warningBox } from "./proposal-styles";

const documentText = "text-ink-soft text-sm";

function AmendmentList({
  amendments,
}: {
  amendments: ContractProposal["asWritten"]["amendments"];
}) {
  const titleId = useId();

  if (amendments.length === 0) {
    return (
      <p className={documentText}>
        Nenhum termo aditivo encontrado no documento.
      </p>
    );
  }

  return (
    <>
      <p className={`${documentText} mt-1 font-semibold`} id={titleId}>
        Termos aditivos no documento
      </p>
      <ol
        aria-labelledby={titleId}
        className={`${documentText} list-decimal pl-5`}
      >
        {amendments.map(({ signingDate, end, minMonthlyVolume }, index) => (
          <li key={index}>
            Assinatura: {signingDate ?? notStated} · Fim: {end ?? notStated} ·
            Volume mínimo: {minMonthlyVolume ?? notStated}
          </li>
        ))}
      </ol>
    </>
  );
}

// What stands beside a proposed value: the document texts it came from, the
// amendments for the amendment flag, and the warnings of that field.
export function ProposalFieldNotes({
  field,
  proposal,
}: {
  field: ProposalField;
  proposal: ContractProposal;
}) {
  return (
    <>
      {documentTexts(field, proposal.asWritten).map(({ label, text }) => (
        <p className={documentText} key={label}>
          {label} {text}
        </p>
      ))}
      {field === "hasAmendment" ? (
        <AmendmentList amendments={proposal.asWritten.amendments} />
      ) : null}
      {proposal.warnings
        .filter((warning) => warning.field === field)
        .map(({ code }) => (
          <p className={`${warningBox} mt-1 px-2 py-1 text-sm`} key={code}>
            {warningTexts[code]}
          </p>
        ))}
    </>
  );
}
