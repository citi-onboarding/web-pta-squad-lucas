import type { Ref } from "react";

import { LineIcon } from "@/shared/components/line-icon";
import { MetricGroupSkeleton } from "@/shared/components/metric-group-skeleton";
import { RequestFailure } from "@/shared/components/request-failure";

export type FocusRef = Ref<HTMLDivElement>;

// The centered body of the empty and failure states. It takes the focus.
const stateCard =
  "border-border-default bg-surface-card rounded-card mt-6 flex flex-col items-center border px-6 py-14 text-center outline-none";

// The look of `RequestFailure` on the agent run screen: a centered title and
// reason, and the primary action of the portal, at least 44 px high.
const failureClassName =
  "[&>p:first-child]:text-brand-navy [&>p:nth-child(2)]:text-text-secondary mt-0! flex flex-col items-center [&>p:first-child]:text-[15px] [&>p:first-child]:font-semibold [&>p:nth-child(2)]:mt-1.5 [&>p:nth-child(2)]:max-w-md [&>p:nth-child(2)]:text-sm";
const retryButtonClassName =
  "bg-brand-amber text-brand-navy [--color-brand-navy:#0b1633] mt-4! inline-flex min-h-11 items-center justify-center rounded-lg px-5 text-sm font-semibold transition-colors hover:bg-[#f7b84d] motion-reduce:transition-none";

// The existing no-access text, in its default look.
export function NoAccess({ error }: { error: Error }) {
  return (
    <RequestFailure
      buttonClassName=""
      className=""
      error={error}
      onRetry={() => undefined}
      retrying={false}
      title="Não foi possível carregar a carga do histórico."
    />
  );
}

export function ReportLoading() {
  return (
    <>
      <p className="text-text-secondary mt-1 text-sm" role="status">
        Carregando a carga do histórico…
      </p>
      <div className="mt-6 space-y-6" aria-hidden="true">
        <div className="border-border-default bg-surface-card rounded-lg border">
          <div className="bg-surface-institutional h-[50px] rounded-t-lg" />
          <div className="p-4">
            <MetricGroupSkeleton className="" items={4} />
            <div className="bg-surface-track mt-4 h-3 rounded-full" />
          </div>
        </div>
        <div className="border-border-default bg-surface-card rounded-lg border">
          <div className="bg-surface-institutional h-[50px] rounded-t-lg" />
          {[0, 1, 2].map((row) => (
            <div
              className="border-border-default border-b px-4 py-4 last:border-b-0"
              key={row}
            >
              <div className="bg-surface-track h-4 w-40 rounded" />
              <div className="bg-surface-track mt-2 h-3 w-56 rounded" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export function ReportFailure({
  error,
  onRetry,
  retrying,
  focusRef,
}: {
  error: Error;
  onRetry: () => void;
  retrying: boolean;
  focusRef: FocusRef;
}) {
  return (
    <div className={stateCard} ref={focusRef} tabIndex={-1}>
      <span className="bg-surface-track mb-4 grid size-13 place-items-center rounded-xl">
        <LineIcon name="circleAlert" size="h-6 w-6" tone="danger" />
      </span>
      <RequestFailure
        buttonClassName={retryButtonClassName}
        className={failureClassName}
        error={error}
        onRetry={onRetry}
        retrying={retrying}
        title="Não foi possível carregar a carga do histórico."
      />
    </div>
  );
}

export function ReportEmpty({ focusRef }: { focusRef: FocusRef }) {
  return (
    <div className={stateCard} ref={focusRef} tabIndex={-1}>
      <span className="bg-surface-track mb-4 grid size-13 place-items-center rounded-xl">
        <LineIcon name="database" size="h-6 w-6" tone="navy" />
      </span>
      <p className="text-brand-navy text-[15px] font-semibold">
        Nenhuma carga registrada.
      </p>
      <p className="text-text-secondary mt-1.5 max-w-md text-sm">
        Os números aparecem aqui depois que a carga do histórico rodar.
      </p>
    </div>
  );
}
