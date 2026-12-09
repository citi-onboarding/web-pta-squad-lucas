import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

import { formatCalendarDay } from "@/shared/lib/calendar-day";

import type { RegisteredContract } from "../types/contract-registration";
import { CheckIcon } from "./proposal-icons";
import {
  cardTitle,
  focusRing,
  focusRingOnNavy,
  proposalCard,
  sectionHeader,
} from "./proposal-styles";

// ".cv", ".ck", ".cvv": the inset boxes of the saved values.
const infoBox =
  "bg-proposal-surface-inset border-line rounded-proposal-control flex flex-col border px-2.5 py-2";
const infoLabel = "text-muted text-[11.5px]";
const infoValue =
  "text-text-primary text-[15px] font-bold [overflow-wrap:anywhere]";

export function ContractConfirmation({
  contract,
}: {
  contract: RegisteredContract;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The form the person was in is gone, so the focus goes to what replaced it.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    // ".conf": the card of the saved contract, like the sections.
    <div
      className={`${proposalCard} motion-safe:animate-proposal-rise`}
      data-proposal-confirmation=""
    >
      <div className={sectionHeader}>
        {/* ".cbadge": the check, white on the navy bar, amber when dark. */}
        <span
          aria-hidden="true"
          className="bg-proposal-bar-icon text-proposal-on-amber motion-safe:animate-proposal-ring inline-flex size-8 shrink-0 items-center justify-center rounded-full"
        >
          <CheckIcon
            pathClassName="[stroke-dasharray:30] motion-safe:animate-proposal-draw"
            size={18}
            strokeWidth={2.6}
          />
        </span>
        <h3
          className={`${cardTitle} rounded-proposal-tag ${focusRingOnNavy}`}
          ref={headingRef}
          tabIndex={-1}
        >
          Contrato cadastrado
        </h3>
      </div>
      <div className="flex flex-col gap-2.5 p-3">
        <p className={infoBox}>
          <span className={infoLabel}>Número do contrato: </span>
          <span className={`${infoValue} tabular-nums`}>{contract.number}</span>
        </p>
        <p className={infoBox}>
          <span className={infoLabel}>Cliente: </span>
          <span className={infoValue}>{contract.customer.name}</span>
        </p>
        <p className={infoBox}>
          <span className={infoLabel}>Data limite de aviso: </span>
          <span className={`${infoValue} tabular-nums`}>
            {formatCalendarDay(contract.noticeDeadline)}
          </span>
        </p>
        <Link
          className={`text-proposal-link rounded-proposal-tag self-start font-bold underline underline-offset-2 ${focusRing}`}
          to="/contratos"
        >
          Ver em Contratos e avisos
        </Link>
      </div>
    </div>
  );
}
