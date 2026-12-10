import { render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { JsonBodyType } from "msw";
import { expect, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl, createTestApiClient } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { LoadReportScreen } from "../components/load-report-screen";

export const REPORT_URL = apiUrl("api/v1/historical-load/report");

export const heading = "Carga do histórico";
export const idempotenceNote =
  "Rodar a carga de novo com os mesmos arquivos não duplica os números.";
export const failureTitle = "Não foi possível carregar a carga do histórico.";
export const noAccess = "Você não tem acesso a esta página";
export const noRun = "Nenhuma carga registrada.";
export const noRunNote =
  "Os números aparecem aqui depois que a carga do histórico rodar.";

export function stubReport(body: JsonBodyType, status = 200) {
  const requests: Request[] = [];

  server.use(
    http.get(REPORT_URL, ({ request }) => {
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
      <LoadReportScreen
        apiClient={createTestApiClient()}
        onUnauthorized={onUnauthorized}
      />
    </TestProviders>,
  );

  return { ...view, onUnauthorized };
}

// One card per file: a region named by the heading with the file name.
export const card = (sourceFile: string) =>
  screen.getByRole("region", { name: sourceFile });

export const findCard = (sourceFile: string) =>
  screen.findByRole("region", { name: sourceFile });

export async function renderLoaded(
  body: JsonBodyType,
  firstFile = "titulos.csv",
) {
  const requests = stubReport(body);
  const view = renderScreen();
  await findCard(firstFile);

  return { ...view, requests };
}

const blockTitles = ["Correções por tipo", "Problemas por tipo"];

// The file cards in the order of the page, by the names of their regions.
export function cardNames() {
  return screen
    .queryAllByRole("region")
    .map((region) => region.getAttribute("aria-labelledby"))
    .map((id) => (id ? document.getElementById(id)?.textContent : undefined))
    .filter(
      (name): name is string =>
        typeof name === "string" && !blockTitles.includes(name),
    );
}

export function expectNoCard() {
  expect(cardNames()).toEqual([]);
  expect(screen.queryByText("Lidas")).toBeNull();
  expect(screen.queryByText("Problemas por tipo")).toBeNull();
}

// The texts of one number of a card: its value and then its detail line.
export function metric(cardElement: HTMLElement, label: string) {
  const term = within(cardElement)
    .getAllByRole("term")
    .find((element) => element.textContent === label);

  if (!term) throw new Error(`No number named "${label}"`);

  return within(term.parentElement!)
    .getAllByRole("definition")
    .map((definition) => definition.textContent);
}

// A block of a card ("Correções por tipo" or "Problemas por tipo"): a region
// named by its heading.
export const block = (cardElement: HTMLElement, title: string) =>
  within(cardElement).getByRole("region", { name: title });

// The problem groups of a card, each a native `details`.
export const groups = (cardElement: HTMLElement) =>
  within(block(cardElement, "Problemas por tipo")).queryAllByRole("group");

// The summary line of a group: label, outcome tag, and count.
export function summaryOf(group: HTMLElement) {
  const summary = group.querySelector("summary");

  if (!summary) throw new Error("The group has no summary");

  return summary;
}

export function groupNamed(cardElement: HTMLElement, label: string) {
  const group = groups(cardElement).find((element) =>
    summaryOf(element).textContent?.startsWith(label),
  );

  if (!group) throw new Error(`No group labelled "${label}"`);

  return group;
}

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The parts of a line, in order, with any spacing between them.
export const line = (...parts: string[]) =>
  new RegExp(`^${parts.map(escapeRegExp).join("\\s*")}$`);
