import { formatRecifeDay } from "@/shared/lib/format-recife-day";

import { cardTexts } from "../lib/texts";
import type { CustomerCard } from "../types/customer";
import { CardSection } from "./card-section";
import { cardSurface } from "./card-surface";

const bands = {
  HIGH: {
    label: "Alto",
    tone: "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-100",
  },
  MEDIUM: {
    label: "Médio",
    tone: "bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100",
  },
  LOW: {
    label: "Baixo",
    tone: "bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100",
  },
};

export function RiskBlock({ risk }: { risk: CustomerCard["risk"] }) {
  const band = risk && bands[risk.band];
  return (
    <CardSection
      className={`${cardSurface} flex flex-col gap-1.5 px-6 py-5`}
      title={cardTexts.risk}
    >
      {risk && band ? (
        <>
          <span
            className={`self-start rounded-full px-3 py-1 text-sm font-semibold ${band.tone}`}
          >
            {band.label}
          </span>
          <p className="text-[15px]">{risk.mainReason}</p>
          <p className="text-muted text-sm">
            Calculado em {formatRecifeDay(risk.calculatedAt)}
          </p>
        </>
      ) : (
        <p className="text-muted text-[15px]">{cardTexts.riskUnavailable}</p>
      )}
    </CardSection>
  );
}
