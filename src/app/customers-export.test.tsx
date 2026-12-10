// Change s3-12-web-csv-export: the "Exportar Excel" link of the customer search
// on /clientes. Real routes with a simulated API. Customers are invented.
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { env } from "@/shared/lib/env/env";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import { handleSession, problem, renderAt } from "./testing/router-harness";

const fieldName = "Buscar cliente por nome, código ou CNPJ";
const linkName = "Exportar Excel";
const exportUrl = apiUrl("api/v1/customers/export");

function customer(name: string, index: number) {
  return {
    id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    erpId: `C${String(index).padStart(4, "0")}`,
    name,
    cnpj: "61636375000137",
    city: "Recife",
    state: "PE",
    segment: "Varejo",
    status: "ACTIVE",
    seller: null,
  };
}

// The list of an empty text and the answer of each searched text.
const answers: Record<string, string[]> = {
  "": ["Aroeira 9"],
  maracatu: ["Maracatu 1"],
  aroeira: ["Aroeira 2"],
  "Bar & Café 100%": ["Bar & Café 100%"],
  nobody: [],
};

function handleCustomers(
  respond: (q: string) => Response | Promise<Response> = (q) =>
    HttpResponse.json({
      customers: (answers[q] ?? []).map((name, index) =>
        customer(name, index + 1),
      ),
    }),
) {
  server.use(
    http.get(apiUrl("api/v1/customers"), ({ request }) =>
      respond(new URL(request.url).searchParams.get("q") ?? ""),
    ),
  );
}

function openCustomers(path = "/clientes", role = "SELLER") {
  handleSession(role);
  renderAt(path);
}

const link = () => screen.getByRole("link", { name: linkName });
const queryLink = () => screen.queryByRole("link", { name: linkName });
const field = () => screen.findByRole("searchbox", { name: fieldName });

// The link is checked once the rows of that answer are on screen, so it cannot
// pass by describing an earlier list.
async function expectLinkAfter(row: string, href: string) {
  await screen.findByRole("link", { name: row });
  await waitFor(() => expect(link()).toHaveAttribute("href", href));
}

describe("customer list Excel export link", () => {
  it("exports the list of customers without a text", async () => {
    handleCustomers();
    openCustomers();

    await expectLinkAfter("Aroeira 9", exportUrl);
    expect(new URL(link().getAttribute("href")!).searchParams.has("q")).toBe(
      false,
    );
  });

  it.each(["SELLER", "MANAGER", "FINANCE"])(
    "offers the link to a %s, who sees the screen",
    async (role) => {
      handleCustomers();
      openCustomers("/clientes", role);

      await expectLinkAfter("Aroeira 9", exportUrl);
    },
  );

  it("sits in the header of the block, after the count and before the search field", async () => {
    handleCustomers();
    openCustomers();
    await expectLinkAfter("Aroeira 9", exportUrl);

    const band = screen
      .getByRole("heading", { name: "Consulta de clientes" })
      .closest<HTMLElement>(".bg-surface-institutional")!;
    const count = within(band).getByText("1 cliente encontrado");

    expect(band).toContainElement(link());
    expect(count.compareDocumentPosition(link())).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(link().compareDocumentPosition(await field())).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("exports a search with its text", async () => {
    handleCustomers();
    openCustomers("/clientes?q=maracatu");

    await expectLinkAfter("Maracatu 1", `${exportUrl}?q=maracatu`);
  });

  it("follows the search, and drops the text when the search is cleared", async () => {
    handleCustomers();
    openCustomers();
    const user = userEvent.setup();
    const input = await field();
    await expectLinkAfter("Aroeira 9", exportUrl);

    await user.type(input, "maracatu");
    await expectLinkAfter("Maracatu 1", `${exportUrl}?q=maracatu`);

    await user.clear(input);
    await user.type(input, "aroeira");
    await expectLinkAfter("Aroeira 2", `${exportUrl}?q=aroeira`);

    await user.clear(input);
    await expectLinkAfter("Aroeira 9", exportUrl);
  });

  it("keeps the link of the results on screen while the text is too short", async () => {
    handleCustomers();
    openCustomers("/clientes?q=maracatu");
    const user = userEvent.setup();
    const input = await field();
    await expectLinkAfter("Maracatu 1", `${exportUrl}?q=maracatu`);

    // One character in place of the text; clearing first would apply the
    // empty text, which lists the customers.
    await user.click(input);
    await user.keyboard("{Control>}a{/Control}a");

    expect(
      await screen.findByText("Digite pelo menos 2 caracteres."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Maracatu 1" })).toBeVisible();
    expect(link()).toHaveAttribute("href", `${exportUrl}?q=maracatu`);
  });

  it("encodes the text, so the server receives it unchanged", async () => {
    const text = "Bar & Café 100%";
    handleCustomers();
    openCustomers(`/clientes?q=${encodeURIComponent(text)}`);

    await screen.findByRole("link", { name: text });
    const address = new URL(link().getAttribute("href")!);

    expect(address.origin + address.pathname).toBe(exportUrl);
    expect([...address.searchParams.keys()]).toEqual(["q"]);
    expect(address.searchParams.get("q")).toBe(text);
  });

  it("takes the address of the API from the environment", async () => {
    handleCustomers();
    openCustomers();

    await screen.findByRole("link", { name: "Aroeira 9" });

    expect(new URL(link().getAttribute("href")!).origin).toBe(
      new URL(env.VITE_API_URL).origin,
    );
  });

  it("is a download link that the keyboard reaches", async () => {
    handleCustomers();
    openCustomers();
    await screen.findByRole("link", { name: "Aroeira 9" });
    const user = userEvent.setup();

    expect(link()).toHaveAttribute("download");
    for (let presses = 0; presses < 30 && document.activeElement !== link();) {
      await user.tab();
      presses += 1;
    }

    expect(link()).toHaveFocus();
  });

  it("is not offered while the first answer is loading", async () => {
    let release = () => {};
    const answered = new Promise<void>((resolve) => {
      release = resolve;
    });
    handleCustomers(async () => {
      await answered;

      return HttpResponse.json({ customers: [] });
    });
    openCustomers();

    expect(await screen.findByText("Buscando clientes…")).toBeInTheDocument();
    expect(queryLink()).toBeNull();
    release();
  });

  it("is not offered after a failed search", async () => {
    handleCustomers(() => problem(400));
    openCustomers("/clientes?q=maracatu");

    expect(
      await screen.findByText("Não foi possível buscar os clientes."),
    ).toBeInTheDocument();
    expect(queryLink()).toBeNull();
  });

  it("is not offered when no customer was found", async () => {
    handleCustomers();
    openCustomers("/clientes?q=nobody");

    expect(
      (await screen.findAllByText("Nenhum cliente encontrado.")).length,
    ).toBeGreaterThan(0);
    expect(queryLink()).toBeNull();
  });

  it("is not offered to an administrator, who cannot open the screen", async () => {
    handleCustomers();
    openCustomers("/clientes", "ADMIN");

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
    expect(queryLink()).toBeNull();
  });
});
