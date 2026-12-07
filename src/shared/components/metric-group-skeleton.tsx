export function MetricGroupSkeleton({ className }: { className: string }) {
  return (
    <div
      className={`border-border-default divide-border-default bg-surface-card grid grid-cols-1 rounded-lg border sm:grid-cols-3 sm:divide-x ${className}`}
    >
      {[0, 1, 2].map((metric) => (
        <div className="px-6 py-5" key={metric}>
          <div className="bg-surface-track h-4 w-28 rounded" />
          <div className="bg-surface-track mt-3 h-8 w-36 rounded" />
          <div className="bg-surface-track mt-2 h-3 w-24 rounded" />
        </div>
      ))}
    </div>
  );
}
