import { cardTexts } from "../lib/texts";
import { CardSection } from "./card-section";

// Reserved for the churn risk band (F27). The answer's `risk` is not read yet.
export function RiskBlock() {
  return (
    <CardSection title={cardTexts.risk}>
      <p className="mt-2">{cardTexts.riskUnavailable}</p>
    </CardSection>
  );
}
