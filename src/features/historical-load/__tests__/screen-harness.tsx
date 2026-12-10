import { render, screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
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
  "Reprocessar os mesmos arquivos não duplica os registros.";
export const oldIdempotenceNote =
  "Rodar a carga de novo com os mesmos arquivos não duplica os números.";
export const overviewName = "Visão geral da carga";
export const filesName = "Arquivos de origem";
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

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The parts of a line, in order, with any spacing between them.
export const line = (...parts: string[]) =>
  new RegExp(`^${parts.map(escapeRegExp).join("\\s*")}$`);

// The overview band: a region named by its heading.
export const overview = () =>
  screen.getByRole("region", { name: overviewName });

export const findOverview = () =>
  screen.findByRole("region", { name: overviewName });

// The three parts of the bar, by the agreed test hook `data-segment`.
export const segments = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>("[data-segment]"));

export const segment = (
  container: HTMLElement,
  name: "loaded" | "discarded" | "pending",
) => container.querySelector<HTMLElement>(`[data-segment="${name}"]`);

// The table of files: named by the heading of its band.
export const filesTable = () => screen.getByRole("table", { name: filesName });

export const queryFilesTable = () =>
  screen.queryByRole("table", { name: filesName });

// The file rows, in the order of the table (the header row is left out).
export const fileRows = () => within(filesTable()).getAllByRole("row").slice(1);

export const fileButtons = () => within(filesTable()).getAllByRole("button");

// The button of a file, by the source name (or the file name when it has none).
export const fileButton = (name: string) =>
  within(filesTable()).getByRole("button", {
    name: new RegExp(escapeRegExp(name)),
  });

export const currentFileButtons = () =>
  fileButtons().filter(
    (button) => button.getAttribute("aria-current") === "true",
  );

export const chooseFile = (user: UserEvent, name: string) =>
  user.click(fileButton(name));

// The analysis panel of a file: a region named "Análise do arquivo · name".
export const analysis = (name: string) =>
  screen.getByRole("region", { name: `Análise do arquivo · ${name}` });

export const queryAnalysis = (name: string) =>
  screen.queryByRole("region", { name: `Análise do arquivo · ${name}` });

// One number of the strip of the analysis: the label and its value share a
// parent, so that the value is read next to its label.
export function stripValue(container: HTMLElement, label: string) {
  const term = within(container).getByText(label, { exact: true });

  return term.parentElement?.textContent ?? null;
}

// A block of the analysis ("Correções por tipo" or "Problemas por tipo").
export const block = (container: HTMLElement, title: string) =>
  within(container).getByRole("region", { name: title });

// The lines of "Correções por tipo": label and count, from the table rows.
export function correctionRows(container: HTMLElement) {
  return within(block(container, "Correções por tipo"))
    .getAllByRole("row")
    .slice(1)
    .map((row) => Array.from(row.children).map((cell) => cell.textContent));
}

// The disclosure buttons of "Problemas por tipo", one per group, in order.
export const groupToggles = (container: HTMLElement) =>
  within(block(container, "Problemas por tipo"))
    .queryAllByRole("button")
    .filter((button) => button.hasAttribute("aria-expanded"));

export function groupToggle(container: HTMLElement, label: string) {
  const toggle = groupToggles(container).find((button) =>
    button.textContent?.startsWith(label),
  );

  if (!toggle) throw new Error(`No group labelled "${label}"`);

  return toggle;
}

// The body a group toggle controls: it holds the records table and footer.
export function groupBody(toggle: HTMLElement) {
  const id = toggle.getAttribute("aria-controls");
  const body = id ? document.getElementById(id) : null;

  if (!body) throw new Error("The group toggle controls no body");

  return body;
}

// Opens a group and returns its body.
export async function openGroup(
  user: UserEvent,
  container: HTMLElement,
  label: string,
) {
  const toggle = groupToggle(container, label);
  await user.click(toggle);

  return groupBody(toggle);
}

// The records of an open group, in order, from its table (header left out).
export function recordRows(body: HTMLElement) {
  return within(within(body).getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map((row) => {
      const cells = Array.from(row.children);

      return {
        row,
        number: cells[0]?.textContent ?? null,
        identifier: cells[1]?.textContent ?? null,
        button: within(row).getByRole("button"),
      };
    });
}

// Neither the overview nor the files table: the report is not shown.
export function expectNoReport() {
  expect(screen.queryByRole("region", { name: overviewName })).toBeNull();
  expect(queryFilesTable()).toBeNull();
  expect(screen.queryByText("Lidas")).toBeNull();
  expect(screen.queryByText("Problemas por tipo")).toBeNull();
}

export async function renderLoaded(body: JsonBodyType) {
  const requests = stubReport(body);
  const view = renderScreen();
  await findOverview();

  return { ...view, requests };
}

// The texts of one number of a container: its value and then its detail.
export function metric(container: HTMLElement, label: string) {
  const term = within(container)
    .getAllByRole("term")
    .find((element) => element.textContent === label);

  if (!term) throw new Error(`No number named "${label}"`);

  return within(term.parentElement!)
    .getAllByRole("definition")
    .map((definition) => definition.textContent);
}

// Whether `first` comes before `second` in the document.
export const isBefore = (first: Element, second: Element) =>
  Boolean(
    first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
