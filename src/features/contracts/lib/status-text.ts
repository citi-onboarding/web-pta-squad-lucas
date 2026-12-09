import { formatCalendarDay } from "@/shared/lib/calendar-day";

import type { Contract } from "../types/contract";

export function statusText({
  status,
  noticeDeadline,
}: Pick<Contract, "status" | "noticeDeadline">): string {
  switch (status.kind) {
    case "EXPIRED":
      return "Vencido";
    case "NOTICE_OVERDUE":
      return "Prazo de aviso vencido";
    case "NOTIFY_BY":
      return `Avisar até ${formatCalendarDay(noticeDeadline)}`;
    case "ON_TRACK":
      return "Em dia";
  }
}
