import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { RequestFailure } from "@/shared/components/request-failure";
import { ApiError } from "@/shared/lib/api/errors";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { agentRunsQueryOptions } from "../queries/agent-runs-query";
import {
  HistoryEmpty,
  HistoryFailure,
  HistoryLoading,
  HistoryRuns,
} from "./agent-runs-history";
import {
  AgentRunsIndicators,
  AgentRunsIndicatorsSkeleton,
} from "./agent-runs-indicators";

type AgentRunsScreenProps = {
  apiClient: ApiClient;
  // Lets the application check the session again when the runs are refused.
  onUnauthorized: () => void;
};

export function AgentRunsScreen({
  apiClient,
  onUnauthorized,
}: AgentRunsScreenProps) {
  const { data, error, isError, isFetching, refetch } = useQuery(
    agentRunsQueryOptions(apiClient),
  );
  const status = error instanceof ApiError ? error.status : undefined;
  const refused = status === 401 || status === 403;
  const view =
    status === 401
      ? "unauthorized"
      : status === 403
        ? "forbidden"
        : isError
          ? "error"
          : !data
            ? "loading"
            : data.runs.length === 0
              ? "empty"
              : "runs";
  const focusTarget = useRef<HTMLDivElement>(null);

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
        Execuções do agente
      </h1>
      <p className="text-text-secondary mt-1 text-sm">
        Veja o que o agente de triagem fez em cada documento e quanto custou.
      </p>

      {view === "forbidden" ? (
        <RequestFailure
          buttonClassName=""
          className=""
          error={error!}
          onRetry={() => undefined}
          retrying={false}
          title="Não foi possível carregar as execuções."
        />
      ) : null}

      {view === "loading" ? (
        <>
          <AgentRunsIndicatorsSkeleton />
          <HistoryLoading />
        </>
      ) : null}

      {view === "error" ? (
        <HistoryFailure
          error={error!}
          focusRef={focusTarget}
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : null}

      {data && (view === "empty" || view === "runs") ? (
        <>
          <AgentRunsIndicators
            averageCostPerDocumentMicrocents={
              data.averageCostPerDocumentMicrocents
            }
            runs={data.runs}
          />
          {view === "empty" ? (
            <HistoryEmpty focusRef={focusTarget} />
          ) : (
            <HistoryRuns focusRef={focusTarget} runs={data.runs} />
          )}
        </>
      ) : null}
    </main>
  );
}
