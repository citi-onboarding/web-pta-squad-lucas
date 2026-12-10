import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { ModalDialog } from "@/shared/components/modal-dialog";
import { RequestFailure } from "@/shared/components/request-failure";
import { ApiError } from "@/shared/lib/api/errors";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { labelFor } from "../lib/load-labels";
import { loadIssueQueryOptions } from "../queries/load-issue-query";
import type { ChosenIssue, LoadIssue } from "../types/load-report";
import { OutcomeTag } from "./outcome-tag";

type LoadIssueDialogProps = {
  apiClient: ApiClient;
  issue: ChosenIssue;
  onClose: () => void;
  // Lets the application check the session again when the detail is refused.
  onUnauthorized: () => void;
};

// The secondary action of the portal's dialogs, at least 44 px high: the
// close button and the retry of a failed detail.
const secondaryButtonClassName =
  "border-border-default text-brand-navy hover:bg-surface-hover bg-surface-card inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-semibold transition-colors motion-reduce:transition-none";

// An empty cell of the spreadsheet.
function displayValue(value: string | null) {
  return value === null || value.trim() === "" ? "—" : value;
}

// Every column of the spreadsheet row, in the order received.
function OriginalRow({ row }: { row: LoadIssue["row"] }) {
  if (row === null || Object.keys(row).length === 0) {
    return (
      <p className="text-text-secondary mt-4 text-sm">
        Linha original não registrada nesta carga.
      </p>
    );
  }

  return (
    <section className="mt-4">
      <h3 className="text-brand-navy text-sm font-semibold">Linha original</h3>
      <dl className="border-border-default divide-border-default mt-2 divide-y rounded-lg border text-sm">
        {Object.entries(row).map(([column, value]) => (
          <div
            className="grid gap-0.5 px-3 py-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-baseline sm:gap-3"
            key={column}
          >
            <dt className="text-text-secondary font-mono text-xs break-words">
              {column}
            </dt>
            <dd className="text-text-primary break-words">
              {displayValue(value)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// The original row and reason of one problem of the load.
export function LoadIssueDialog({
  apiClient,
  issue,
  onClose,
  onUnauthorized,
}: LoadIssueDialogProps) {
  const { data, error, isFetching, refetch } = useQuery(
    loadIssueQueryOptions(apiClient, issue.id),
  );
  const status = error instanceof ApiError ? error.status : undefined;
  const refused = status === 401 || status === 403;

  // As on the report: an ended session or a changed role updates the app.
  useEffect(() => {
    if (refused) {
      onUnauthorized();
    }
    // Reported once per failure, whatever the identity of the callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refused]);

  return (
    <ModalDialog
      footer={
        <button
          className={secondaryButtonClassName}
          onClick={onClose}
          type="button"
        >
          Fechar
        </button>
      }
      icon="fileText"
      onClose={onClose}
      title={labelFor(issue.problemType)}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="text-brand-navy font-mono font-semibold break-all">
          {issue.sourceFile}
        </span>
        <span aria-hidden="true" className="text-text-secondary">
          ·
        </span>
        <span className="tabular-nums">Linha {issue.rowNumber}</span>{" "}
        {issue.outcome === null ? null : <OutcomeTag outcome={issue.outcome} />}
      </div>

      {data ? <OriginalRow row={data.row} /> : null}

      {!data && !error ? (
        <p className="text-text-secondary mt-4 text-sm" role="status">
          Carregando a pendência…
        </p>
      ) : null}

      {status === 404 ? (
        <p className="text-text-primary mt-4 text-sm" role="alert">
          Esta pendência não existe mais. Atualize a página.
        </p>
      ) : null}

      {error && status !== 404 ? (
        <RequestFailure
          buttonClassName={secondaryButtonClassName}
          className="text-sm [&>p:first-child]:font-semibold"
          error={error}
          onRetry={() => void refetch()}
          retrying={isFetching}
          title="Não foi possível abrir a pendência."
        />
      ) : null}
    </ModalDialog>
  );
}
