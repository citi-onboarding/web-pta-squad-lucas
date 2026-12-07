import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

import { formatCalendarDay } from "@/shared/lib/calendar-day";

import type { RegisteredContract } from "../types/contract-registration";
import { CheckIcon } from "./proposal-icons";
import { focusRingOnNavy } from "./proposal-styles";

// ".cv", ".ck", ".cvv": the translucent boxes of the saved values.
const infoBox =
  "bg-proposal-inverse-line rounded-proposal-control flex flex-col px-2.5 py-2";
const infoLabel = "text-on-navy-muted text-[11.5px]";
const infoValue = "text-[15px] font-bold [overflow-wrap:anywhere]";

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
    // ".conf": the navy card of the saved contract.
    <div className="shadow-proposal-raised rounded-proposal-frame motion-safe:animate-proposal-rise mt-3.5 flex flex-col gap-3 [background-image:var(--proposal-glow-amber),linear-gradient(135deg,var(--color-brand-navy),var(--color-proposal-navy-deep))] p-[18px] text-white">
      {/* ".cbadge": the amber check, with its ring. */}
      <span
        aria-hidden="true"
        className="bg-brand-amber text-foreground motion-safe:animate-proposal-ring inline-flex size-[52px] items-center justify-center self-start rounded-full"
      >
        <CheckIcon
          pathClassName="[stroke-dasharray:30] motion-safe:animate-proposal-draw"
          size={28}
          strokeWidth={2.6}
        />
      </span>
      <h3
        className={`rounded-proposal-tag text-[19px] leading-[1.25] font-extrabold ${focusRingOnNavy}`}
        ref={headingRef}
        tabIndex={-1}
      >
        Contrato cadastrado
      </h3>
      <p className={infoBox}>
        <span className={infoLabel}>Número do contrato: </span>
        <span className={`${infoValue} font-mono`}>{contract.number}</span>
      </p>
      <p className={infoBox}>
        <span className={infoLabel}>Cliente: </span>
        <span className={infoValue}>{contract.customer.name}</span>
      </p>
      <p className={infoBox}>
        <span className={infoLabel}>Data limite de aviso: </span>
        <span className={`${infoValue} font-mono`}>
          {formatCalendarDay(contract.noticeDeadline)}
        </span>
      </p>
      <Link
        className={`rounded-proposal-tag self-start font-bold text-white underline underline-offset-2 ${focusRingOnNavy}`}
        to="/contratos"
      >
        Ver em Contratos e avisos
      </Link>
    </div>
  );
}
