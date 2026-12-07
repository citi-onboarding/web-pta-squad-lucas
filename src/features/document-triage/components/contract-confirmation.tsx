import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

import { formatCalendarDay } from "@/shared/lib/calendar-day";

import type { RegisteredContract } from "../types/contract-registration";
import { focusRing } from "./proposal-styles";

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
    <div className="mt-4">
      <h3
        className={`text-lg font-semibold ${focusRing}`}
        ref={headingRef}
        tabIndex={-1}
      >
        Contrato cadastrado
      </h3>
      <p>Número do contrato: {contract.number}</p>
      <p>Cliente: {contract.customer.name}</p>
      <p>Data limite de aviso: {formatCalendarDay(contract.noticeDeadline)}</p>
      <Link
        className={`mt-2 inline-block underline ${focusRing}`}
        to="/contratos"
      >
        Ver em Contratos e avisos
      </Link>
    </div>
  );
}
