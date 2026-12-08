import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import type { ComponentProps } from "react";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import { WeeklyRevenueView } from "@/features/dashboard/components/weekly-revenue-view";
import { TabBar } from "@/shared/components/tab-bar";
import { OverdueCustomersPage } from "@/features/overdue-customers/components/overdue-customers-page";

import type { PendingItem } from "@/features/dashboard/components/pending-panel";
import { AlertsBanner } from "@/features/dashboard/components/alerts-banner";

import { describeContractNotices } from "@/features/contracts/lib/contract-notices";
import { useContractNotices } from "@/features/contracts/queries/use-contract-notices";
import { useOverdueSummary } from "@/features/overdue-customers/queries/use-overdue-summary";
import { formatCents } from "@/shared/lib/format-cents";

import { useChurnRiskList } from "@/features/churn-risk/queries/churn-risk-queries";
import { ApiError } from "@/shared/lib/api/errors";

import { getApiClient } from "../api-client";

const sections = [
  {
    id: "weekly",
    label: "Semana",
    intro: "Faturamento da semana, comparação com a anterior e vendedores.",
  },
  {
    id: "overdue",
    label: "Clientes em atraso",
    intro: "Acompanhe os clientes com títulos vencidos e priorize a cobrança.",
  },
] as const;

type Section = (typeof sections)[number]["id"];

// Read current risk and overdue data while the weekly tab is shown.
function WeeklySection({
  client,
  onUnauthorized,
  onOpenOverdue,
  viewerId,
  ...view
}: Omit<ComponentProps<typeof WeeklyRevenueView>, "overdueItem" | "risk"> & {
  viewerId: string;
  onOpenOverdue: () => void;
}) {
  const overdue = useOverdueSummary(client, onUnauthorized);
  const {
    data: riskList,
    error: riskError,
    isPending,
  } = useChurnRiskList(client, viewerId);
  useEffect(() => {
    if (riskError instanceof ApiError && riskError.status === 401) {
      onUnauthorized();
    }
  }, [riskError, onUnauthorized]);

  const items = riskList?.items;
  const high = items?.filter((item) => item.band === "HIGH").length ?? 0;
  const risk = {
    counts: items && !riskError ? { high, medium: items.length - high } : null,
    isPending,
  };
  // The overdue figures are today's, whichever week is on screen.
  const overdueItem: PendingItem = {
    label: "Clientes em atraso",
    icon: "users",
    tone: "danger",
    value: overdue.data ? String(overdue.data.items.length) : "—",
    detail: overdue.data
      ? `${formatCents(overdue.data.items.reduce((sum, item) => sum + item.overdueCents, 0))} em títulos vencidos`
      : overdue.isError
        ? "Indisponível no momento"
        : "Carregando…",
    action: overdue.data
      ? { label: "Ver clientes em atraso", onClick: onOpenOverdue }
      : undefined,
  };

  return (
    <WeeklyRevenueView
      {...view}
      client={client}
      onUnauthorized={onUnauthorized}
      overdueItem={overdueItem}
      risk={risk}
    />
  );
}

export function DashboardPage({
  userName,
  viewerId,
}: {
  userName: string;
  viewerId: string;
}) {
  const [section, setSection] = useState<Section>("weekly");
  const [weekStart, setWeekStart] = useState<string>();
  const apiClient = getApiClient();
  const queryClient = useQueryClient();
  const checkIdentity = useCallback(() => {
    void queryClient.refetchQueries({
      queryKey: identityQueryOptions(apiClient).queryKey,
    });
  }, [apiClient, queryClient]);

  const contracts = useContractNotices(apiClient);
  const notices = contracts.notices;
  const contractItem: PendingItem = {
    label: "Contratos para avisar",
    icon: "fileText",
    tone: "amber",
    value: notices ? String(notices.total) : "—",
    detail: notices
      ? describeContractNotices(notices)
      : contracts.isError
        ? "Indisponível no momento"
        : "Carregando…",
    action: notices ? { label: "Ver contratos", to: "/contratos" } : undefined,
  };
  const firstName = userName.trim().split(/\s+/)[0];

  return (
    <main
      className="mx-auto w-full max-w-5xl min-w-0 px-4 py-8"
      data-surface="tinted"
    >
      <div>
        <h1 className="sr-only">Painel do comercial</h1>
        {firstName ? (
          <p className="text-brand-navy text-[2.0625rem] leading-tight font-semibold tracking-tight">
            Olá, {firstName}
          </p>
        ) : null}
        <p
          className="text-text-secondary animate-results-in mt-1.5 text-[0.9375rem] motion-reduce:animate-none"
          key={section}
        >
          {sections.find(({ id }) => id === section)?.intro}
        </p>
      </div>

      {notices && notices.total > 0 ? (
        <AlertsBanner
          actions={[{ label: "Ver contratos", to: "/contratos" }]}
          parts={[
            `${notices.total} ${notices.total === 1 ? "contrato" : "contratos"} para avisar`,
          ]}
          total={notices.total}
        />
      ) : null}

      <TabBar
        className="mt-5"
        idPrefix="dashboard"
        label="Seções do painel"
        onChange={(id) => setSection(id as Section)}
        tabs={[
          ...sections.map(({ id, label }) => ({ id, label })),
          {
            id: "monthly",
            label: (
              <>
                Evolução mensal <span className="text-xs">· Em breve</span>
              </>
            ),
            disabled: true,
          },
        ]}
        value={section}
      />

      {sections.map(({ id }) => (
        <div
          key={id}
          role="tabpanel"
          id={`dashboard-panel-${id}`}
          aria-labelledby={`dashboard-tab-${id}`}
          hidden={section !== id}
          className="min-w-0"
        >
          {section === id &&
            (id === "weekly" ? (
              <WeeklySection
                client={apiClient}
                viewerId={viewerId}
                onUnauthorized={checkIdentity}
                weekStart={weekStart}
                onWeekChange={setWeekStart}
                contractItem={contractItem}
                onOpenOverdue={() => setSection("overdue")}
              />
            ) : (
              <OverdueCustomersPage
                client={apiClient}
                onUnauthorized={checkIdentity}
              />
            ))}
        </div>
      ))}
    </main>
  );
}
