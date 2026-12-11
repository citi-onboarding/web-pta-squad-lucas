import { useId } from "react";

import { alertParts } from "../lib/order-review-labels";
import { ProposalWarningsCard, warningsList } from "./proposal-warnings-card";

type Props = {
  alerts: string[];
  notice: string | null;
};

// The alerts of the order draft, on the card of what to check, each with its
// label in bold, as the contract's warnings.
export function ReviewAlerts({ alerts, notice }: Props) {
  const titleId = useId();

  return (
    <ProposalWarningsCard titleId={titleId}>
      {alerts.length > 0 ? (
        <ul aria-labelledby={titleId} className={warningsList}>
          {alerts.map((alert) => {
            const { label, text } = alertParts(alert);

            return (
              <li key={alert}>
                {label ? (
                  <>
                    <strong className="text-text-primary">{label}</strong>{" "}
                  </>
                ) : null}
                {text}
              </li>
            );
          })}
        </ul>
      ) : null}
      {notice ? (
        <p className={alerts.length > 0 ? "mt-2" : ""}>{notice}</p>
      ) : null}
    </ProposalWarningsCard>
  );
}
