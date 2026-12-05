import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import { WeeklyRevenueView } from "@/features/dashboard/components/weekly-revenue-view";
import { LastSyncBadge } from "@/features/erp-sync/components/last-sync-badge";
import { OverdueCustomersPage } from "@/features/overdue-customers/components/overdue-customers-page";
import { OverdueSummaryCard } from "@/features/overdue-customers/components/overdue-summary-card";

import { getApiClient } from "../api-client";

const sections = [
  { id: "weekly", label: "Semana" },
  { id: "overdue", label: "Clientes em atraso" },
] as const;

type Section = (typeof sections)[number]["id"];

export function DashboardPage({ userName }: { userName: string }) {
  const [section, setSection] = useState<Section>("weekly");
  const [weekStart, setWeekStart] = useState<string>();
  const tabs = useRef<Partial<Record<Section, HTMLButtonElement | null>>>({});
  const apiClient = getApiClient();
  const queryClient = useQueryClient();
  const checkIdentity = useCallback(() => {
    void queryClient.refetchQueries({
      queryKey: identityQueryOptions(apiClient).queryKey,
    });
  }, [apiClient, queryClient]);

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    let next: Section;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowRight":
        next = section === "weekly" ? "overdue" : "weekly";
        break;
      case "Home":
        next = "weekly";
        break;
      case "End":
        next = "overdue";
        break;
      default:
        return;
    }
    event.preventDefault();
    setSection(next);
    tabs.current[next]?.focus();
  }

  const firstName = userName.trim().split(/\s+/)[0];

  return (
    <main className="mx-auto w-full max-w-5xl min-w-0 px-4 py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="sr-only">Painel do comercial</h1>
          {firstName ? (
            <p className="text-3xl font-bold tracking-tight text-[#0E1B3D] dark:text-zinc-100">
              Olá, {firstName}
            </p>
          ) : null}
          <p className="mt-1 text-sm text-[#4A5672] dark:text-zinc-300">
            Como está o comercial nesta semana.
          </p>
        </div>
        <div className="self-start sm:self-center">
          <LastSyncBadge apiClient={apiClient} variant="pill" />
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Seções do painel"
        className="mt-5 inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 text-sm shadow-xs dark:border-zinc-700 dark:bg-zinc-900"
      >
        {sections.map(({ id, label }) => (
          <button
            key={id}
            ref={(element) => {
              tabs.current[id] = element;
            }}
            type="button"
            role="tab"
            id={`dashboard-tab-${id}`}
            aria-controls={`dashboard-panel-${id}`}
            aria-selected={section === id}
            tabIndex={section === id ? 0 : -1}
            className={`rounded-lg px-3.5 py-1.5 ${section === id ? "bg-[#0E1B3D] font-semibold text-white dark:bg-zinc-700" : "text-[#4A5672] dark:text-zinc-200"}`}
            onClick={() => setSection(id)}
            onKeyDown={onTabKeyDown}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          role="tab"
          disabled
          aria-selected={false}
          className="px-3.5 py-1.5 text-[#4A5672] dark:text-zinc-300"
        >
          Evolução mensal <span className="text-xs">· Em breve</span>
        </button>
      </div>

      {sections.map(({ id }) => (
        <div
          key={id}
          role="tabpanel"
          id={`dashboard-panel-${id}`}
          aria-labelledby={`dashboard-tab-${id}`}
          hidden={section !== id}
          className="mt-4 min-w-0"
        >
          {section === id &&
            (id === "weekly" ? (
              <WeeklyRevenueView
                client={apiClient}
                onUnauthorized={checkIdentity}
                weekStart={weekStart}
                onWeekChange={setWeekStart}
                overdueSummary={
                  <OverdueSummaryCard
                    client={apiClient}
                    onUnauthorized={checkIdentity}
                  />
                }
              />
            ) : (
              <OverdueCustomersPage
                client={apiClient}
                onUnauthorized={checkIdentity}
                embedded
              />
            ))}
        </div>
      ))}
    </main>
  );
}
