import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { Ref } from "react";

import { LineIcon } from "@/shared/components/line-icon";
import { MetricGroupSkeleton } from "@/shared/components/metric-group-skeleton";
import { RequestFailure } from "@/shared/components/request-failure";
import { ApiError } from "@/shared/lib/api/errors";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { formatRunTime } from "../lib/format-run-time";
import { loadReportQueryOptions } from "../queries/load-report-query";
import type { ChosenIssue, LoadReport } from "../types/load-report";
import { LoadFileCard } from "./load-file-card";
import { LoadIssueDialog } from "./load-issue-dialog";

type LoadReportScreenProps = {
  apiClient: ApiClient;
  // Lets the application check the session again when the report is refused.
  onUnauthorized: () => void;
};

// What the screen shows, from the state of the request.
type View =
  "unauthorized" | "forbidden" | "error" | "loading" | "empty" | "report";

function getView(
  status: number | undefined,
  isError: boolean,
  data: LoadReport | undefined,
): View {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (isError) return "error";
  if (!data) return "loading";

  return data.run === null ? "empty" : "report";
}

type FocusRef = Ref<HTMLDivElement>;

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
function NoAccess({ error }: { error: Error }) {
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

function ReportLoading() {
  return (
    <>
      <p className="text-text-secondary mt-1 text-sm" role="status">
        Carregando a carga do histórico…
      </p>
      <MetricGroupSkeleton className="mt-6" items={4} />
    </>
  );
}

function ReportFailure({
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

function ReportEmpty({ focusRef }: { focusRef: FocusRef }) {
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

function Report({
  run,
  files,
  focusRef,
  onChooseIssue,
}: {
  run: NonNullable<LoadReport["run"]>;
  files: LoadReport["files"];
  focusRef: FocusRef;
  onChooseIssue: (issue: ChosenIssue) => void;
}) {
  return (
    <div className="outline-none" ref={focusRef} tabIndex={-1}>
      <p className="text-text-secondary mt-1 text-sm">
        Última carga: {formatRunTime(run.recordedAt)}
      </p>
      <p className="text-text-secondary text-sm">
        Rodar a carga de novo com os mesmos arquivos não duplica os números.
      </p>
      {files.map((file) => (
        <LoadFileCard
          file={file}
          key={file.sourceFile}
          onChooseIssue={onChooseIssue}
        />
      ))}
    </div>
  );
}

export function LoadReportScreen({
  apiClient,
  onUnauthorized,
}: LoadReportScreenProps) {
  const { data, error, isError, isFetching, refetch } = useQuery(
    loadReportQueryOptions(apiClient),
  );
  const status = error instanceof ApiError ? error.status : undefined;
  const refused = status === 401 || status === 403;
  const view = getView(status, isError, data);
  const focusTarget = useRef<HTMLDivElement>(null);
  const [chosenIssue, setChosenIssue] = useState<ChosenIssue | null>(null);

  // The state that replaces the loading state takes the focus, without
  // scrolling past the menu.
  useEffect(() => {
    focusTarget.current?.focus({ preventScroll: true });
  }, [view]);

  // A role changed during the session also updates the menu.
  useEffect(() => {
    if (refused) {
      onUnauthorized();
    }
    // Reported once per failure, whatever the identity of the callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refused]);

  return (
    <main
      className="mx-auto w-full max-w-5xl flex-1 px-4 py-10"
      data-surface="tinted"
    >
      <h1 className="text-brand-navy text-3xl font-semibold tracking-tight">
        Carga do histórico
      </h1>

      {view === "forbidden" ? <NoAccess error={error!} /> : null}

      {view === "loading" ? <ReportLoading /> : null}

      {view === "error" ? (
        <ReportFailure
          error={error!}
          focusRef={focusTarget}
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : null}

      {view === "empty" ? <ReportEmpty focusRef={focusTarget} /> : null}

      {view === "report" && data?.run ? (
        <Report
          files={data.files}
          focusRef={focusTarget}
          onChooseIssue={setChosenIssue}
          run={data.run}
        />
      ) : null}

      {/* Mounted only while open, so its detail is requested only then and
          the focus returns to the problem chosen this time. */}
      {chosenIssue ? (
        <LoadIssueDialog
          apiClient={apiClient}
          issue={chosenIssue}
          key={chosenIssue.id}
          onClose={() => setChosenIssue(null)}
          onUnauthorized={onUnauthorized}
        />
      ) : null}
    </main>
  );
}
