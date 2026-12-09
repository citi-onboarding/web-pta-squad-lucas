import { useId, useState } from "react";

import { hasLongTexts } from "../lib/long-texts";
import { documentTexts, notStated, warningTexts } from "../lib/proposal-texts";
import type { ProposalField } from "../lib/proposal-texts";
import type { ContractProposal } from "../types/contract-proposal";
import { DocumentIcon, WarningIcon } from "./proposal-icons";
import {
  linkButton,
  notesList,
  noteIcon,
  warningNote,
  warningNoteIcon,
} from "./proposal-styles";

// ".nt": a line of the document, after its picture. The picture stands in the
// margin, so that two lines can be clamped.
const noteText = "relative min-w-0 pl-[19px] [overflow-wrap:anywhere]";
const marginIcon = `${noteIcon} absolute top-0 left-0`;

function AmendmentList({
  amendments,
}: {
  amendments: ContractProposal["asWritten"]["amendments"];
}) {
  const titleId = useId();

  if (amendments.length === 0) {
    return (
      <p className={`${notesList} ${noteText}`}>
        <DocumentIcon className={marginIcon} />
        Nenhum termo aditivo encontrado no documento.
      </p>
    );
  }

  return (
    <div className={notesList}>
      <p className={`${noteText} font-semibold`} id={titleId}>
        <DocumentIcon className={marginIcon} />
        Termos aditivos no documento
      </p>
      <ol aria-labelledby={titleId} className="list-decimal pl-[37px]">
        {amendments.map(({ signingDate, end, minMonthlyVolume }, index) => (
          <li key={index}>
            Assinatura: {signingDate ?? notStated} · Fim: {end ?? notStated} ·
            Volume mínimo: {minMonthlyVolume ?? notStated}
          </li>
        ))}
      </ol>
    </div>
  );
}

// What stands beside a proposed value: the document texts it came from, the
// amendments for the amendment flag, and the warnings of that field.
export function ProposalFieldNotes({
  field,
  proposal,
  id,
}: {
  field: ProposalField;
  proposal: ContractProposal;
  // Gives the described elements their ids, see notesDescription.
  id?: string;
}) {
  const ownId = useId();
  const baseId = id ?? ownId;
  const isLong = hasLongTexts(field, proposal.asWritten);
  const [isExpanded, setExpanded] = useState(false);
  const texts = documentTexts(field, proposal.asWritten);

  return (
    <>
      <div className={notesList}>
        <div
          className={
            isLong && !isExpanded ? "line-clamp-2" : "flex flex-col gap-0.5"
          }
          id={`${baseId}-texts`}
        >
          {texts.map(({ label, text }) => (
            <p className={noteText} key={label}>
              <DocumentIcon className={marginIcon} />
              {label} {text}
            </p>
          ))}
        </div>
        {isLong ? (
          <button
            aria-controls={`${baseId}-texts`}
            aria-expanded={isExpanded}
            className={`${linkButton} self-start`}
            onClick={() => setExpanded((current) => !current)}
            type="button"
          >
            {isExpanded ? "ver menos" : "ver completo"}
          </button>
        ) : null}
      </div>
      <div id={`${baseId}-more`}>
        {field === "hasAmendment" ? (
          <AmendmentList amendments={proposal.asWritten.amendments} />
        ) : null}
        {proposal.warnings
          .filter((warning) => warning.field === field)
          .map(({ code }) => (
            <p className={warningNote} key={code}>
              <WarningIcon className={warningNoteIcon} />
              <span className="min-w-0">{warningTexts[code]}</span>
            </p>
          ))}
      </div>
    </>
  );
}
