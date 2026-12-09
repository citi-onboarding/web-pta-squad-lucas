import { formatCalendarDay } from "@/shared/lib/calendar-day";

import type { Contract } from "../types/contract";

export type ContractNotices = {
  // Contracts whose notice the company still has to send.
  total: number;
  overdue: number;
  upcoming: number;
  // The nearest notice date among the contracts still on time.
  nextDeadline: string | null;
};

// Counts what the API already classified; no rule is repeated here.
export function summarizeContractNotices(
  contracts: Contract[],
): ContractNotices {
  const upcoming = contracts.filter(
    ({ status }) => status.kind === "NOTIFY_BY",
  );
  const overdue = contracts.filter(
    ({ status }) => status.kind === "NOTICE_OVERDUE",
  );
  const nextDeadline =
    upcoming.map(({ noticeDeadline }) => noticeDeadline).sort()[0] ?? null;

  return {
    total: upcoming.length + overdue.length,
    overdue: overdue.length,
    upcoming: upcoming.length,
    nextDeadline,
  };
}

export function describeContractNotices({
  upcoming,
  overdue,
  nextDeadline,
}: ContractNotices) {
  const parts = [
    upcoming > 0 && nextDeadline
      ? `${upcoming} até ${formatCalendarDay(nextDeadline).slice(0, 5)}`
      : null,
    overdue > 0 ? `${overdue} com prazo vencido` : null,
  ].filter(Boolean);

  return parts.length > 0 ? parts.join(" e ") : "Nenhum aviso pendente";
}
