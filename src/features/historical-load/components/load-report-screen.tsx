import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { LineIcon } from "@/shared/components/line-icon";
import { ApiError } from "@/shared/lib/api/errors";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { formatRunTime } from "../lib/format-run-time";
import { loadReportQueryOptions } from "../queries/load-report-query";
import type { ChosenIssue, LoadReport } from "../types/load-report";
import { FileAnalysis } from "./file-analysis";
import { LoadIssueDialog } from "./load-issue-dialog";
import { LoadOverview } from "./load-overview";
import {
  NoAccess,
  ReportEmpty,
  ReportFailure,
  ReportLoading,
} from "./report-states";
import type { FocusRef } from "./report-states";
import { SourceFiles } from "./source-files";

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
  // Component state only: the selection does not change the address.
  const [selected, setSelected] = useState(files[0]?.sourceFile ?? "");
  const file = files.find((entry) => entry.sourceFile === selected) ?? files[0];

  return (
    <div className="outline-none" ref={focusRef} tabIndex={-1}>
      <p className="text-text-secondary mt-1 text-sm">
        Última carga: {formatRunTime(run.recordedAt)}
      </p>
      <div className="mt-6 space-y-6">
        <LoadOverview files={files} />
        <SourceFiles
          files={files}
          onSelect={setSelected}
          selected={file?.sourceFile ?? ""}
        />
        {file ? (
          <FileAnalysis
            file={file}
            key={file.sourceFile}
            onChooseIssue={onChooseIssue}
          />
        ) : null}
      </div>
      <p className="text-text-secondary mt-6 flex items-center gap-2 text-sm">
        <LineIcon name="shield" tone="navy" />
        Reprocessar os mesmos arquivos não duplica os registros.
      </p>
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
