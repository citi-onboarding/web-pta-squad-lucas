import { render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { AgentRunsScreen } from "../components/agent-runs-screen";

export const RUNS_URL = apiUrl("api/v1/triage/runs");

// What the history header says once the runs have arrived. Anchored, so that
// "Nenhuma execução registrada." in the empty history does not match.
export const countNote =
  /^(\d+ execução registrada\.|\d+ execuções registradas\.|Mostrando as \d+ execuções mais recentes\.)$/;

export function stubRuns(body: JsonBodyType, status = 200) {
  const requests: Request[] = [];

  server.use(
    http.get(RUNS_URL, ({ request }) => {
      requests.push(request.clone());

      return HttpResponse.json(body, { status });
    }),
  );

  return requests;
}

export function renderScreen() {
  const onUnauthorized = vi.fn();
  const view = render(
    <TestProviders>
      <AgentRunsScreen
        apiClient={createTestApiClient()}
        onUnauthorized={onUnauthorized}
      />
    </TestProviders>,
  );

  return { ...view, onUnauthorized };
}

export async function renderLoaded(body: JsonBodyType) {
  stubRuns(body);
  const view = renderScreen();
  await screen.findByText(countNote);

  return view;
}

export const historyRegion = () =>
  screen.getByRole("region", { name: "Histórico de execuções" });

export const historyTable = () =>
  screen.getByRole("table", { name: "Execuções do agente de triagem" });

// The rows of runs, without the row of column headers.
export const runRows = () =>
  within(historyTable()).getAllByRole("row").slice(1);

export const cellsOf = (row: HTMLElement) => within(row).getAllByRole("cell");

// The cells of the only run of the screen, by the name of their column.
export function onlyRun() {
  const [date, result, document, cost, duration, tokens, called, refused] =
    cellsOf(runRows()[0]!) as [
      HTMLElement,
      HTMLElement,
      HTMLElement,
      HTMLElement,
      HTMLElement,
      HTMLElement,
      HTMLElement,
      HTMLElement,
    ];

  return {
    date,
    result,
    document,
    cost,
    duration,
    tokens,
    called,
    refused,
  };
}

export const toolNames = (cell: HTMLElement) =>
  within(cell)
    .queryAllByRole("listitem")
    .map((item) => item.textContent);

// The texts of one indicator: its value and then its note.
export function indicator(label: string) {
  const term = screen
    .getAllByRole("term")
    .find((element) => element.textContent === label);

  if (!term) throw new Error(`No indicator named "${label}"`);

  return within(term.parentElement!)
    .getAllByRole("definition")
    .map((definition) => definition.textContent);
}
