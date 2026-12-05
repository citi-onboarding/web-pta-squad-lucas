import { cardTexts } from "../lib/texts";
import { CardSection } from "./card-section";
import { cardSurface } from "./card-surface";

// Reserved for the churn risk band (F27). The answer's `risk` is not read yet.
export function RiskBlock() {
  return (
    <CardSection
      className={`${cardSurface} flex flex-col gap-1.5 px-6 py-5`}
      title={cardTexts.risk}
    >
      <p className="text-muted text-[15px]">{cardTexts.riskUnavailable}</p>
    </CardSection>
  );
}
