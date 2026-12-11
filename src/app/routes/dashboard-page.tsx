import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import type { ComponentProps } from "react";
import { useSearchParams } from "react-router-dom";

import { identityQueryOptions } from "@/features/auth/queries/identity-query";
import type { User } from "@/features/auth/types/user";
import { MonthlyRevenueView } from "@/features/dashboard/components/monthly-revenue-view";
import { WeeklyRevenueView } from "@/features/dashboard/components/weekly-revenue-view";
import { useFinanceOrdersSummary } from "@/features/orders/queries/use-finance-orders-summary";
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
  {
    id: "monthly",
    label: "Evolução mensal",
    intro:
      "Selecione um mês para consultar os valores por vendedor e categoria.",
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
  userRole,
  viewerId,
}: {
  userName: string;
  userRole: User["role"];
  viewerId: string;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSection: Section =
    searchParams.get("aba") === "evolucao"
      ? "monthly"
      : searchParams.get("aba") === "atraso"
        ? "overdue"
        : "weekly";
  const [section, setSection] = useState<Section>(initialSection);
  const handleSectionChange = (next: Section) => {
    setSection(next);
    if (searchParams.has("aba")) {
      const updated = new URLSearchParams(searchParams);
      updated.delete("aba");
      setSearchParams(updated, { replace: true });
    }
  };
  const [weekStart, setWeekStart] = useState<string>();
  const apiClient = getApiClient();
  const queryClient = useQueryClient();
  const checkIdentity = useCallback(() => {
    void queryClient.refetchQueries({
      queryKey: identityQueryOptions(apiClient).queryKey,
    });
  }, [apiClient, queryClient]);

  const canSeeContracts = userRole === "MANAGER";
  const contracts = useContractNotices(apiClient, canSeeContracts);
  const notices = canSeeContracts ? contracts.notices : undefined;
  const contractItem: PendingItem | undefined = canSeeContracts
    ? {
        label: "Contratos para avisar",
        icon: "fileText",
        tone: "amber",
        value: notices ? String(notices.total) : "—",
        detail: notices
          ? describeContractNotices(notices)
          : contracts.isError
            ? "Indisponível no momento"
            : "Carregando…",
        action: notices
          ? { label: "Ver contratos", to: "/contratos" }
          : undefined,
      }
    : undefined;

  const financeOrders = useFinanceOrdersSummary(apiClient, checkIdentity);
  const financeSummary = financeOrders.summary;
  const financeAction =
    userRole === "FINANCE"
      ? { label: "Ver fila do financeiro", to: "/financeiro/fila" }
      : { label: "Ver pedidos", to: "/pedidos" };
  const financeItem: PendingItem = {
    label: "Pedidos no financeiro",
    icon: "wallet",
    tone: "navy",
    value: financeSummary ? String(financeSummary.count) : "—",
    detail: financeSummary
      ? financeSummary.count > 0
        ? `${formatCents(financeSummary.totalCents)} aguardando decisão`
        : "Nenhum pedido aguardando decisão"
      : financeOrders.isError
        ? "Indisponível no momento"
        : "Carregando…",
    action: financeSummary ? financeAction : undefined,
  };

  const contractAlerts = notices?.total ?? 0;
  const financeAlerts = financeSummary?.count ?? 0;
  const totalAlerts = contractAlerts + financeAlerts;
  const alertParts = [
    ...(contractAlerts > 0
      ? [
          `${contractAlerts} ${contractAlerts === 1 ? "contrato" : "contratos"} para avisar`,
        ]
      : []),
    ...(financeAlerts > 0
      ? [
          `${financeAlerts} ${financeAlerts === 1 ? "pedido parado" : "pedidos parados"} no financeiro`,
        ]
      : []),
  ];
  const alertActions = [
    ...(contractAlerts > 0
      ? [{ label: "Ver contratos", to: "/contratos" }]
      : []),
    ...(financeAlerts > 0 ? [financeAction] : []),
  ];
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

      {totalAlerts > 0 ? (
        <AlertsBanner
          actions={alertActions}
          parts={alertParts}
          total={totalAlerts}
        />
      ) : null}

      <TabBar
        className="mt-5"
        idPrefix="dashboard"
        label="Seções do painel"
        onChange={(id) => handleSectionChange(id as Section)}
        tabs={sections.map(({ id, label }) => ({ id, label }))}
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
                financeItem={financeItem}
                onOpenOverdue={() => setSection("overdue")}
              />
            ) : id === "overdue" ? (
              <OverdueCustomersPage
                client={apiClient}
                onUnauthorized={checkIdentity}
              />
            ) : (
              <MonthlyRevenueView
                client={apiClient}
                onUnauthorized={checkIdentity}
              />
            ))}
        </div>
      ))}
    </main>
  );
}
