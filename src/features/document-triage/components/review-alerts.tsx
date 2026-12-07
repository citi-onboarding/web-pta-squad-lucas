type Props = {
  alerts: string[];
  notice: string | null;
};

export function ReviewAlerts({ alerts, notice }: Props) {
  return (
    <>
      <h3 className="mt-4 font-semibold">Alertas</h3>
      {alerts.length > 0 ? (
        <ul aria-label="Alertas" className="list-disc pl-5">
          {alerts.map((alert) => (
            <li key={alert}>{alert}</li>
          ))}
        </ul>
      ) : null}
      {notice ? <p>{notice}</p> : null}
    </>
  );
}
