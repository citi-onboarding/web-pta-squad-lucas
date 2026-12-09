type Props = {
  alerts: string[];
  notice: string | null;
};

import { reviewAlertBox, reviewMuted, reviewSubtitle } from "./review-styles";

export function ReviewAlerts({ alerts, notice }: Props) {
  return (
    <>
      <h4 className={reviewSubtitle}>Alertas</h4>
      {alerts.length > 0 ? (
        <ul
          aria-label="Alertas"
          className={`marker:text-brand-amber list-disc space-y-1 pl-8 ${reviewAlertBox}`}
        >
          {alerts.map((alert) => (
            <li key={alert}>{alert}</li>
          ))}
        </ul>
      ) : null}
      {notice ? <p className={reviewMuted}>{notice}</p> : null}
    </>
  );
}
