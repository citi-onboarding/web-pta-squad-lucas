import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { ModalDialog } from "@/shared/components/modal-dialog";
import { RequestFailure } from "@/shared/components/request-failure";
import { ApiError } from "@/shared/lib/api/errors";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { labelFor } from "../lib/load-labels";
import { loadIssueQueryOptions } from "../queries/load-issue-query";
import type { ChosenIssue } from "../types/load-report";
import { OriginalRowTable } from "./original-row-table";
import { OutcomeText } from "./outcome-text";
import { RowSummary } from "./row-summary";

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
      animateExit
      closeLabel="Fechar detalhes"
      fitViewport
      footer={({ close, closing }) => (
        <button
          className={secondaryButtonClassName}
          disabled={closing}
          onClick={() => close()}
          type="button"
        >
          Fechar
        </button>
      )}
      icon="fileText"
      onClose={onClose}
      shortRise
      size="wide"
      title="Detalhes da ocorrência"
    >
      <h3 className="text-brand-navy text-lg leading-snug font-semibold break-words">
        {labelFor(issue.problemType)}
      </h3>
      <p className="text-text-secondary mt-1 text-sm break-words">
        {issue.sourceFile} ·{" "}
        <span className="tabular-nums">Linha {issue.rowNumber}</span>
        {issue.outcome === null ? null : (
          <>
            {" · "}
            <OutcomeText outcome={issue.outcome} />
          </>
        )}
      </p>

      {data?.row ? (
        <RowSummary row={data.row} sourceFile={issue.sourceFile} />
      ) : null}
      {data ? <OriginalRowTable row={data.row} /> : null}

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
