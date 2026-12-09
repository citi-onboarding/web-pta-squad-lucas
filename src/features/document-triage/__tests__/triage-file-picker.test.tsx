import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createTestApiClient } from "@/shared/testing/test-api-client";
import { TestProviders } from "@/shared/testing/test-providers";

import { TriageScreen } from "../components/triage-screen";

const CHOOSE = "Escolher arquivo";
const NONE = "Aguardando documento";
const LIMIT_HINT = "Formato PDF · Até 10 MB";
const CHANGE = "Trocar";

function file(name = "order.pdf", type = "application/pdf", size = 1_536) {
  return new File([new Uint8Array(size)], name, { type });
}

function renderScreen(fetch?: typeof globalThis.fetch) {
  render(
    <TestProviders>
      <TriageScreen
        onDraftOpened={() => undefined}
        apiClient={createTestApiClient(fetch ? { fetch } : {})}
        onUnauthorized={() => {}}
      />
    </TestProviders>,
  );
}

const fileInput = () => screen.getByLabelText<HTMLInputElement>("Arquivo PDF");
const sendButton = () =>
  screen.getByRole("button", { name: "Enviar para triagem" });

// The input's `accept` hint must not hide the refusal from the test.
const actor = () => userEvent.setup({ applyAccept: false });

describe("TriageScreen file choice", () => {
  it("shows the action, the notice and the limit while nothing is chosen", () => {
    renderScreen();

    expect(screen.getByText(CHOOSE)).toBeInTheDocument();
    expect(screen.getByText(NONE)).toBeInTheDocument();
    expect(screen.getByText(LIMIT_HINT)).toBeInTheDocument();
    expect(screen.queryByText(CHANGE)).not.toBeInTheDocument();
  });

  it("shows a card with the name, the size and the change action", async () => {
    const name = "pedido-ficticio.pdf";
    renderScreen();

    await actor().upload(fileInput(), file(name));

    expect(screen.getByText(name, { selector: "[title]" })).toHaveAttribute(
      "title",
      name,
    );
    // The input lies over the card, so it has to give the full name on hover.
    expect(fileInput()).toHaveAttribute("title", name);
    expect(screen.getByText("2 KB")).toBeInTheDocument();
    expect(screen.getByText(CHANGE)).toBeInTheDocument();
    expect(screen.queryByText(CHOOSE)).not.toBeInTheDocument();
    expect(screen.queryByText(NONE)).not.toBeInTheDocument();
    expect(screen.queryByText(LIMIT_HINT)).not.toBeInTheDocument();
  });

  it("writes a large size in megabytes, in pt-BR", async () => {
    renderScreen();

    await actor().upload(
      fileInput(),
      file("order.pdf", "application/pdf", 2_621_440),
    );

    expect(screen.getByText("2,5 MB")).toBeInTheDocument();
  });

  it.each([
    {
      case: "a file that is not a PDF",
      chosen: () => file("photo.png", "image/png"),
      message: "Escolha um arquivo PDF.",
    },
    {
      case: "an oversized PDF",
      chosen: () => file("big.pdf", "application/pdf", 10_485_761),
      message: "O arquivo excede o limite de 10 MiB.",
    },
  ])("keeps the area without a card for $case", async ({ chosen, message }) => {
    const refused = chosen();
    renderScreen();

    await actor().upload(fileInput(), refused);

    expect(screen.getByText(refused.name)).toBeInTheDocument();
    expect(screen.getByText(CHOOSE)).toBeInTheDocument();
    expect(screen.queryByText(NONE)).not.toBeInTheDocument();
    expect(screen.queryByText(CHANGE)).not.toBeInTheDocument();

    await actor().click(sendButton());

    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(screen.queryByText(CHANGE)).not.toBeInTheDocument();
  });

  it("keeps one native file control, named by its label and reached by Tab", async () => {
    renderScreen();

    await actor().tab();

    expect(fileInput()).toHaveFocus();
    expect(fileInput()).toHaveAttribute("type", "file");
    expect(fileInput()).toHaveAccessibleName("Arquivo PDF");
    // Only the send action: the drawn "buttons" are not further controls.
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("lays the file control over the area and over the card", async () => {
    renderScreen();

    expect(fileInput().parentElement).toHaveTextContent(CHOOSE);

    await actor().upload(fileInput(), file());

    expect(fileInput().parentElement).toHaveTextContent(CHANGE);
  });
});

describe("TriageScreen empty file area", () => {
  it("invites the person to drop or select a document", () => {
    renderScreen();

    expect(screen.getByText("Arraste seu documento até aqui")).toBeVisible();
    expect(
      screen.getByText("ou selecione um arquivo do seu computador"),
    ).toBeVisible();
  });
});

describe("TriageScreen drag and drop", () => {
  const urlDescriptors = {
    createObjectURL: Object.getOwnPropertyDescriptor(URL, "createObjectURL"),
    revokeObjectURL: Object.getOwnPropertyDescriptor(URL, "revokeObjectURL"),
  };

  beforeEach(() => {
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: () => "blob:dropped",
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: () => {},
    });
  });

  afterEach(() => {
    for (const [name, descriptor] of Object.entries(urlDescriptors)) {
      if (descriptor) Object.defineProperty(URL, name, descriptor);
      else Reflect.deleteProperty(URL, name);
    }
  });

  function drop(target: Element | Window, dropped: File) {
    return fireEvent.drop(target, {
      dataTransfer: { files: [dropped], types: ["Files"] },
    });
  }

  it("announces the drop while a file is dragged over the area", () => {
    renderScreen();

    fireEvent.dragEnter(fileInput(), {
      dataTransfer: { files: [], types: ["Files"] },
    });

    expect(screen.getByText("Solte o PDF para adicionar")).toBeVisible();
    expect(
      screen.queryByText("Arraste seu documento até aqui"),
    ).not.toBeInTheDocument();

    fireEvent.dragLeave(fileInput());

    expect(screen.getByText("Arraste seu documento até aqui")).toBeVisible();
    expect(
      screen.queryByText("Solte o PDF para adicionar"),
    ).not.toBeInTheDocument();
  });

  it("chooses a file dropped on the area", () => {
    renderScreen();

    drop(fileInput(), file("dropped.pdf"));

    expect(
      screen.getByText("dropped.pdf", { selector: "p[title]" }),
    ).toBeVisible();
    expect(screen.getByText("Arquivo pronto para envio")).toBeVisible();
    expect(screen.getByText(CHANGE)).toBeVisible();
  });

  it("chooses a file dropped beside the area and does not let the browser open it", () => {
    renderScreen();

    const notCancelled = drop(
      screen.getByRole("heading", { name: "Triagem de documentos" }),
      file("beside.pdf"),
    );

    expect(notCancelled).toBe(false);
    expect(
      screen.getByText("beside.pdf", { selector: "p[title]" }),
    ).toBeVisible();
    expect(screen.getByText("Arquivo pronto para envio")).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Triagem de documentos" }),
    ).toBeVisible();
  });

  it("chooses a file dropped on the page itself", () => {
    renderScreen();

    drop(document.body, file("page.pdf"));

    expect(
      screen.getByText("page.pdf", { selector: "p[title]" }),
    ).toBeVisible();
  });

  it("chooses nothing while the answer is pending", async () => {
    renderScreen(() => new Promise<Response>(() => {}));
    await actor().upload(fileInput(), file("first.pdf"));
    await actor().click(sendButton());
    expect(screen.getByLabelText("Análise do documento")).toHaveTextContent(
      "first.pdf",
    );

    drop(document.body, file("second.pdf"));

    expect(screen.getByLabelText("Análise do documento")).toHaveTextContent(
      "first.pdf",
    );
    expect(screen.queryByText("second.pdf")).not.toBeInTheDocument();
  });
});
