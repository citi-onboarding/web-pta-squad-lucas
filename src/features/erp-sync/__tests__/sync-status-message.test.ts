import { describe, expect, it } from "vitest";

import { getSyncStatusMessage } from "../lib/sync-status-message";
import type { SyncStatus } from "../types/sync-status";

const SYNCED_AT = Date.parse("2026-11-27T17:05:00Z"); // 14:05 in America/Maceio
const SAME_DAY = Date.parse("2026-11-27T18:00:00Z");
const NEXT_DAY = Date.parse("2026-11-28T12:00:00Z");

function ready(overrides: Partial<SyncStatus>) {
  return {
    kind: "ready" as const,
    status: {
      lastSuccessfulSyncAt: SYNCED_AT,
      running: false,
      erpAvailable: true,
      ...overrides,
    } satisfies SyncStatus,
  };
}

describe("test environment", () => {
  it("runs in the America/Maceio time zone (UTC-3)", () => {
    expect(new Date(2026, 10, 27, 12).getTimezoneOffset()).toBe(180);
  });
});

describe("getSyncStatusMessage", () => {
  it("shows the synced message with date and time when the ERP is available", () => {
    expect(getSyncStatusMessage(ready({}), SAME_DAY)).toBe(
      "Sincronizado com o ERP em 27/11/2026 14:05",
    );
  });

  it("shows the synced message when availability is unknown", () => {
    expect(getSyncStatusMessage(ready({ erpAvailable: null }), SAME_DAY)).toBe(
      "Sincronizado com o ERP em 27/11/2026 14:05",
    );
  });

  it("shows only the time when the ERP is down and the data is from today", () => {
    expect(getSyncStatusMessage(ready({ erpAvailable: false }), SAME_DAY)).toBe(
      "ERP fora do ar · dados de 14:05",
    );
  });

  it("shows the full date when the ERP is down and the data is from an earlier day", () => {
    expect(getSyncStatusMessage(ready({ erpAvailable: false }), NEXT_DAY)).toBe(
      "ERP fora do ar · dados de 27/11/2026 14:05",
    );
  });

  it("waits for the first sync when no run has finished", () => {
    expect(
      getSyncStatusMessage(
        ready({
          lastSuccessfulSyncAt: null,
          erpAvailable: null,
          running: true,
        }),
        SAME_DAY,
      ),
    ).toBe("Aguardando a primeira sincronização com o ERP");
  });

  it("waits for the first sync when the ERP is available but nothing synced", () => {
    expect(
      getSyncStatusMessage(
        ready({ lastSuccessfulSyncAt: null, erpAvailable: true }),
        SAME_DAY,
      ),
    ).toBe("Aguardando a primeira sincronização com o ERP");
  });

  it("reports the outage when the ERP is down before any successful sync", () => {
    expect(
      getSyncStatusMessage(
        ready({ lastSuccessfulSyncAt: null, erpAvailable: false }),
        SAME_DAY,
      ),
    ).toBe("ERP fora do ar · nenhum dado sincronizado ainda");
  });

  it("reports the status as unavailable without claiming anything else", () => {
    expect(getSyncStatusMessage({ kind: "unavailable" }, SAME_DAY)).toBe(
      "Status da sincronização indisponível",
    );
  });

  it("shows a neutral message while the first answer is pending", () => {
    expect(getSyncStatusMessage({ kind: "pending" }, SAME_DAY)).toBe(
      "Verificando sincronização com o ERP…",
    );
  });
});
