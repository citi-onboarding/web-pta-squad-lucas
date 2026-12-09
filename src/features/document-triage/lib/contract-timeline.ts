import {
  formatCalendarDay,
  parseTypedCalendarDay,
} from "@/shared/lib/calendar-day";

import type { ProposedContract } from "../types/contract-proposal";
import { formValuesFromProposal } from "./contract-form";
import type { ContractFormValues } from "./contract-form";

export type ContractTimeline = {
  start: string;
  end: string;
  // Where the deadline falls in the term, from 0 (start) to 100 (end).
  deadline: { day: string; position: number } | null;
};

type TermValues = Pick<
  ContractFormValues,
  "startDate" | "endDate" | "noticeDays"
>;

const DAY_MS = 86_400_000;

// Whole days since 1970 of a YYYY-MM-DD, built from its numbers so that no
// local midnight is involved.
function dayNumber(isoDay: string) {
  const [year, month, day] = isoDay.split("-").map(Number);

  return Date.UTC(year!, month! - 1, day!) / DAY_MS;
}

function typedDay(typed: string) {
  const parsed = parseTypedCalendarDay(typed);

  return parsed.ok ? parsed.value : null;
}

function timeline(
  start: string | null,
  end: string | null,
  deadline: string | null,
): ContractTimeline | null {
  if (!start || !end || end < start) {
    return null;
  }

  const length = dayNumber(end) - dayNumber(start);
  const elapsed = deadline ? dayNumber(deadline) - dayNumber(start) : 0;
  const position =
    length === 0 ? 0 : Math.min(100, Math.max(0, (elapsed / length) * 100));

  return {
    start: formatCalendarDay(start),
    end: formatCalendarDay(end),
    deadline: deadline
      ? {
          day: formatCalendarDay(deadline),
          position: Math.round(position * 10) / 10,
        }
      : null,
  };
}

// The term as proposed, or, once the start, the end, or the notice days of the
// form changed, only the start and the end of the form: the deadline is then
// calculated at saving (design D8).
export function contractTimeline(
  proposed: ProposedContract,
  values?: TermValues,
): ContractTimeline | null {
  const filled = formValuesFromProposal(proposed);
  const isChanged =
    values !== undefined &&
    (values.startDate !== filled.startDate ||
      values.endDate !== filled.endDate ||
      values.noticeDays !== filled.noticeDays);

  return isChanged
    ? timeline(typedDay(values.startDate), typedDay(values.endDate), null)
    : timeline(proposed.startDate, proposed.endDate, proposed.noticeDeadline);
}

export type NoticeStatus = {
  text: string;
  tone: "ok" | "attention" | "error";
};

// The days before the deadline from which the person is told to give notice.
const NOTICE_SOON_DAYS = 30;

// How the proposal's dates stand on a calendar day, shown under the timeline
// (spec: term timeline). A presentation only: it changes no value.
export function noticeStatus(
  proposed: ProposedContract,
  today: string,
): NoticeStatus | null {
  const { endDate, noticeDeadline } = proposed;

  if (!endDate || !noticeDeadline) {
    return null;
  }

  if (today > endDate) {
    return { text: "Vencido", tone: "error" };
  }

  if (today > noticeDeadline) {
    return { text: "Prazo de aviso vencido", tone: "attention" };
  }

  if (dayNumber(noticeDeadline) - dayNumber(today) <= NOTICE_SOON_DAYS) {
    return {
      text: `Avisar até ${formatCalendarDay(noticeDeadline)}`,
      tone: "attention",
    };
  }

  return { text: "Em dia", tone: "ok" };
}

// The browser's calendar day, as YYYY-MM-DD.
export function calendarToday(now: Date) {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${now.getFullYear()}-${month}-${day}`;
}
