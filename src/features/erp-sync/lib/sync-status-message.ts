import type { SyncStatus } from "../types/sync-status";
import { formatDateTime, formatTime, isSameLocalDay } from "./format-date-time";

export type SyncStatusView =
  | { kind: "pending" }
  | { kind: "unavailable" }
  | { kind: "ready"; status: SyncStatus };

export function getSyncStatusMessage(
  view: SyncStatusView,
  now: number,
  variant: "header" | "administration" = "administration",
) {
  if (view.kind === "pending") {
    return "Verificando sincronização com o ERP…";
  }

  if (view.kind === "unavailable") {
    return "Status da sincronização indisponível";
  }

  const { lastSuccessfulSyncAt, erpAvailable } = view.status;

  if (lastSuccessfulSyncAt === null) {
    return erpAvailable === false
      ? "ERP fora do ar · nenhum dado sincronizado ainda"
      : "Aguardando a primeira sincronização com o ERP";
  }

  if (erpAvailable === false) {
    return isSameLocalDay(lastSuccessfulSyncAt, now)
      ? `ERP fora do ar · dados de ${formatTime(lastSuccessfulSyncAt)}`
      : `ERP fora do ar · dados de ${formatDateTime(lastSuccessfulSyncAt)}`;
  }

  const prefix =
    variant === "header" ? "ERP sincronizado em" : "Sincronizado com o ERP em";
  return `${prefix} ${formatDateTime(lastSuccessfulSyncAt)}`;
}
