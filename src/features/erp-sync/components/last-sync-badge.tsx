import { useQuery } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getSyncStatusMessage } from "../lib/sync-status-message";
import type { SyncStatusView } from "../lib/sync-status-message";
import { useNow } from "../lib/use-now";
import { syncStatusQueryOptions } from "../queries/sync-status-query";

type Tone = "synced" | "outage" | "neutral";

// The message always carries the meaning; color only reinforces it.
const TONE_CLASSES: Record<Tone, string> = {
  synced:
    "border-b border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-50",
  outage:
    "border-y-2 border-amber-500 bg-amber-100 font-semibold text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-50",
  neutral:
    "border-b border-zinc-300 bg-zinc-100 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100",
};

const PILL_TONE_CLASSES: Record<Tone, { container: string; dot: string }> = {
  synced: {
    container:
      "border border-slate-200/90 bg-white text-[#5B6782] shadow-xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200",
    dot: "bg-emerald-500",
  },
  outage: {
    container:
      "border border-amber-400 bg-amber-50 font-semibold text-amber-950 shadow-xs dark:border-amber-500 dark:bg-amber-950 dark:text-amber-100",
    dot: "bg-amber-500",
  },
  neutral: {
    container:
      "border border-slate-200/90 bg-white text-[#5B6782] shadow-xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300",
    dot: "bg-slate-400",
  },
};

function getTone(view: SyncStatusView): Tone {
  if (view.kind !== "ready") {
    return "neutral";
  }

  if (view.status.erpAvailable === false) {
    return "outage";
  }

  return view.status.lastSuccessfulSyncAt === null ? "neutral" : "synced";
}

export function LastSyncBadge({
  apiClient,
  variant = "banner",
}: {
  apiClient: ApiClient;
  variant?: "banner" | "pill";
}) {
  const { data, isError } = useQuery(syncStatusQueryOptions(apiClient));
  const now = useNow();
  // A failed refresh keeps the last good answer on screen.
  const view: SyncStatusView = data
    ? { kind: "ready", status: data }
    : isError
      ? { kind: "unavailable" }
      : { kind: "pending" };
  const tone = getTone(view);

  if (variant === "pill") {
    const pill = PILL_TONE_CLASSES[tone];
    const pillMessage = getSyncStatusMessage(view, now).replace(
      /^Sincronizado com o ERP em /,
      "ERP sincronizado em ",
    );
    return (
      <p
        className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs ${pill.container}`}
        role="status"
      >
        <span
          aria-hidden="true"
          className={`h-2 w-2 shrink-0 rounded-full ${pill.dot}`}
        />
        <span>{pillMessage}</span>
      </p>
    );
  }

  return (
    <div className={`w-full ${TONE_CLASSES[tone]}`}>
      <p className="mx-auto w-full max-w-5xl px-4 py-3 text-sm" role="status">
        {getSyncStatusMessage(view, now)}
      </p>
    </div>
  );
}
