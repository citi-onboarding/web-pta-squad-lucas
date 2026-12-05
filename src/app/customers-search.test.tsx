// Change s2-02-web-customer-search, cycle 1: the customer search on /clientes.
// Real routes with a simulated API. Customers are invented.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import { advance, freezeTime, settle } from "./testing/app-harness";
import {
  failureReasons,
  handleSession,
  problem,
  renderAt,
  signInHeading,
  unauthorized,
} from "./testing/router-harness";

const fieldName = "Buscar cliente por nome, código ou CNPJ";
const hint = "Digite pelo menos 2 caracteres.";
const pending = "Buscando clientes…";
const failed = "Não foi possível buscar os clientes.";
const limitReached = "Mostrando 20 clientes. Refine a busca para ver outros.";
const noAccess = "Você não tem acesso a esta página";
const retry = "Tentar novamente";

type Status = "ACTIVE" | "BLOCKED" | "INACTIVE" | "PROSPECT";

function customer(
  index: number,
  overrides: Partial<{
    name: string;
    status: Status;
    seller: { id: string; name: string } | null;
  }> = {},
) {
  const suffix = String(index).padStart(12, "0");

  return {
    id: `00000000-0000-4000-8000-${suffix}`,
    erpId: `C${String(index).padStart(4, "0")}`,
    name: `Maracatu ${String(index)}`,
    cnpj: "61636375000137",
    city: "Recife",
    state: "PE",
    segment: "Varejo",
    status: "ACTIVE" as Status,
    seller: {
      id: "11111111-1111-4111-8111-111111111111",
      name: "Patrícia Lins",
    } as { id: string; name: string } | null,
    ...overrides,
  };
}

const found = (...customers: ReturnType<typeof customer>[]) =>
  HttpResponse.json({ customers });

const many = (count: number) =>
  found(...Array.from({ length: count }, (_, index) => customer(index + 1)));

// Records the `q` of every search request.
function handleSearch(
  respond: (q: string) => Response | Promise<Response> = () =>
    found(customer(1)),
) {
  const queries: string[] = [];

  server.use(
    http.get(apiUrl("api/v1/customers"), ({ request }) => {
      const q = new URL(request.url).searchParams.get("q") ?? "";
      queries.push(q);

      return respond(q);
    }),
  );

  return queries;
}

async function openSearch(path = "/clientes", role = "SELLER") {
  const session = handleSession(role);
  const router = renderAt(path);
  const field = await screen.findByRole<HTMLInputElement>("searchbox", {
    name: fieldName,
  });

  return { ...session, router, field };
}

const typeText = (field: HTMLElement, text: string) =>
  userEvent.setup().type(field, text);

const change = (field: HTMLElement, value: string) =>
  fireEvent.change(field, { target: { value } });

const findTable = () => screen.findByRole("table");

afterEach(() => {
  vi.useRealTimers();
});

describe("customer search access", () => {
  it("refuses an administrator without a customer request", async () => {
    const queries = handleSearch();
    handleSession("ADMIN");
    renderAt("/clientes?q=maracatu");

    expect(await screen.findByText(noAccess)).toBeInTheDocument();
    expect(queries).toEqual([]);
  });
});

describe("search as the person types", () => {
  it("shows a labelled field and the hint, without a request", async () => {
    const queries = handleSearch();
    const { field } = await openSearch();

    expect(field).toHaveAttribute("maxlength", "100");
    expect(screen.getByRole("search")).toContainElement(field);
    expect(screen.getByText(hint)).toBeInTheDocument();
    expect(queries).toEqual([]);
  });

  it("makes no request below 2 characters after trimming", async () => {
    const queries = handleSearch();
    const { field } = await openSearch();
    freezeTime();

    change(field, " a ");
    await advance(1_000);
    await settle();

    expect(screen.getByText(hint)).toBeInTheDocument();
    expect(queries).toEqual([]);
  });

  it("searches the trimmed text once, 300 ms after typing stops", async () => {
    const queries = handleSearch();
    const { field } = await openSearch();
    freezeTime();

    change(field, " mara");
    await advance(200);
    change(field, " maracatu ");
    await advance(299);
    await settle();
    expect(queries).toEqual([]);

    await advance(1);
    await settle();
    expect(queries).toEqual(["maracatu"]);
  });

  it("searches at once on Enter, without a second request", async () => {
    const queries = handleSearch();
    const { field } = await openSearch();
    freezeTime();

    change(field, "maracatu");
    fireEvent.submit(field.closest("form")!);
    await settle();
    expect(queries).toEqual(["maracatu"]);

    await advance(1_000);
    await settle();
    expect(queries).toEqual(["maracatu"]);
  });
});

describe("search results", () => {
  it("says that it is searching while the answer is pending", async () => {
    const answer = Promise.withResolvers<Response>();
    handleSearch(() => answer.promise);
    const { field } = await openSearch();

    await typeText(field, "maracatu");

    expect(await screen.findByText(pending)).toBeInTheDocument();
    answer.resolve(found(customer(1)));
    expect(await findTable()).toBeInTheDocument();
    expect(screen.queryByText(pending)).not.toBeInTheDocument();
  });

  it("lists the fields in the order received and announces the count", async () => {
    const second = customer(2, { name: "Zeta Maracatu" });
    const first = customer(1, { name: "Alfa Maracatu" });
    handleSearch(() => found(second, first));
    const { field } = await openSearch();

    await typeText(field, "maracatu");

    const table = await findTable();
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Cliente", "Código", "CNPJ", "Cidade/UF", "Situação"]);
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);
    expect(
      within(rows[0]!).getByRole("link", { name: "Zeta Maracatu" }),
    ).toHaveAttribute("href", `/clientes/${second.id}`);
    for (const text of ["C0002", "61.636.375/0001-37", "Recife/PE", "Ativo"]) {
      expect(rows[0]).toHaveTextContent(text);
    }
    expect(rows[1]).toHaveTextContent("Alfa Maracatu");
    expect(
      screen.getByText("2 clientes encontrados").closest('[role="status"]'),
    ).not.toBeNull();
  });

  it.each([
    ["ACTIVE", "Ativo"],
    ["BLOCKED", "Bloqueado"],
    ["INACTIVE", "Inativo"],
    ["PROSPECT", "Prospecto"],
  ] as const)("labels the status %s as %s", async (status, label) => {
    handleSearch(() => found(customer(1, { status })));
    const { field } = await openSearch();

    await typeText(field, "maracatu");

    expect(
      within(await findTable()).getByRole("cell", { name: label }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 cliente encontrado")).toBeInTheDocument();
  });

  it("shows no seller column to a seller", async () => {
    handleSearch();
    const { field } = await openSearch();

    await typeText(field, "maracatu");

    const table = await findTable();
    expect(
      within(table).queryByRole("columnheader", { name: "Vendedor" }),
    ).not.toBeInTheDocument();
    expect(table).not.toHaveTextContent("Patrícia Lins");
  });

  it.each(["MANAGER", "FINANCE"])(
    "shows the seller, or that there is none, to %s",
    async (role) => {
      handleSearch(() => found(customer(1), customer(2, { seller: null })));
      const { field } = await openSearch("/clientes", role);

      await typeText(field, "maracatu");

      const table = await findTable();
      expect(
        within(table).getByRole("columnheader", { name: "Vendedor" }),
      ).toBeInTheDocument();
      const rows = within(table).getAllByRole("row").slice(1);
      expect(rows[0]).toHaveTextContent("Patrícia Lins");
      expect(rows[1]).toHaveTextContent("Sem vendedor");
    },
  );

  it("does not show the results of another text while searching", async () => {
    const answer = Promise.withResolvers<Response>();
    handleSearch((q) =>
      q === "maracatu" ? found(customer(1)) : answer.promise,
    );
    const { field } = await openSearch();
    await typeText(field, "maracatu");
    expect(await screen.findByText("Maracatu 1")).toBeInTheDocument();

    change(field, "surubim");

    expect(await screen.findByText(pending)).toBeInTheDocument();
    expect(screen.queryByText("Maracatu 1")).not.toBeInTheDocument();
  });
});

describe("search states", () => {
  it("says that nothing was found and hints at accents", async () => {
    handleSearch(() => found());
    const { field } = await openSearch();

    await typeText(field, "maracatu");

    expect(
      await screen.findByText("Nenhum cliente encontrado."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Digite os acentos como no cadastro."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("asks to refine the search when 20 customers come back", async () => {
    handleSearch(() => many(20));
    const { field } = await openSearch();

    await typeText(field, "maracatu");

    expect(await screen.findByText(limitReached)).toBeInTheDocument();
  });

  it("does not ask to refine with 19 customers", async () => {
    handleSearch(() => many(19));
    const { field } = await openSearch();

    await typeText(field, "maracatu");

    expect(
      await screen.findByText("19 clientes encontrados"),
    ).toBeInTheDocument();
    expect(screen.queryByText(limitReached)).not.toBeInTheDocument();
  });
});

describe("search failures", () => {
  it.each([
    ["a server error", () => problem(500), failureReasons.server],
    [
      "a connection error",
      () => HttpResponse.error(),
      failureReasons.connection,
    ],
  ])(
    "shows a safe reason after %s and searches again on request",
    async (_label, failure, reason) => {
      let isDown = true;
      handleSearch(() => (isDown ? failure() : found(customer(1))));
      const { field } = await openSearch();

      await typeText(field, "maracatu");

      expect(await screen.findByText(failed)).toBeInTheDocument();
      expect(screen.getByText(reason)).toBeInTheDocument();
      expect(screen.queryByText(/SERVER DETAIL/)).not.toBeInTheDocument();

      isDown = false;
      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: retry }));

      expect(await screen.findByText("Maracatu 1")).toBeInTheDocument();
      expect(screen.queryByText(failed)).not.toBeInTheDocument();
    },
  );

  it("shows the failure, not partial rows, for an answer off contract", async () => {
    handleSearch(() =>
      HttpResponse.json({
        customers: [{ ...customer(1), status: "UNKNOWN" }],
      }),
    );
    const { field } = await openSearch();

    await typeText(field, "maracatu");

    expect(await screen.findByText(failed)).toBeInTheDocument();
    expect(screen.getByText(failureReasons.server)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: retry })).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("asks to change a refused text, without a retry", async () => {
    const queries = handleSearch(() => problem(400));
    const { field } = await openSearch();

    await typeText(field, "maracatu");

    expect(
      await screen.findByText("Altere o texto e tente novamente."),
    ).toBeInTheDocument();
    expect(screen.getByText(failed)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: retry }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/SERVER DETAIL/)).not.toBeInTheDocument();
    expect(queries).toHaveLength(1);
  });

  it("checks the session again after a 401 and goes to the sign-in", async () => {
    const { field, router, session } = await openSearch();
    handleSearch(() => {
      session.active = false;

      return unauthorized();
    });

    await typeText(field, "maracatu");

    expect(
      await screen.findByRole("heading", { name: signInHeading }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/entrar");
  });

  it("shows no customer data after a 403 and checks the session", async () => {
    handleSearch(() => problem(403));
    const { field, identityRequests } = await openSearch();
    const checks = identityRequests.length;

    await typeText(field, "maracatu");

    expect(await screen.findByText(noAccess)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(identityRequests.length).toBeGreaterThan(checks),
    );
  });
});

describe("search text in the address", () => {
  it("keeps the trimmed text in ?q=, replacing the history entry", async () => {
    handleSearch();
    const { field, router } = await openSearch();

    await typeText(field, " maracatu ");

    await waitFor(() =>
      expect(router.state.location.search).toBe("?q=maracatu"),
    );
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("fills the field and searches when opened with ?q=", async () => {
    const queries = handleSearch();
    const { field } = await openSearch("/clientes?q=maracatu");

    expect(field).toHaveValue("maracatu");
    expect(await screen.findByText("Maracatu 1")).toBeInTheDocument();
    expect(queries).toEqual(["maracatu"]);
  });

  it("searches only the first 100 characters of a longer ?q=", async () => {
    const queries = handleSearch();
    const { field } = await openSearch(`/clientes?q=${"a".repeat(150)}`);

    await waitFor(() => expect(queries).toEqual(["a".repeat(100)]));
    expect(field).toHaveValue("a".repeat(100));
  });

  it("clears the search when the menu entry is chosen", async () => {
    handleSearch();
    const { router } = await openSearch("/clientes?q=maracatu");
    expect(await screen.findByText("Maracatu 1")).toBeInTheDocument();

    await userEvent
      .setup()
      .click(screen.getByRole("link", { name: "Clientes" }));

    // The page may be mounted again, so the field is looked up anew.
    await waitFor(() =>
      expect(screen.getByRole("searchbox", { name: fieldName })).toHaveValue(
        "",
      ),
    );
    expect(router.state.location.search).toBe("");
    expect(screen.getByText(hint)).toBeInTheDocument();
    expect(screen.queryByText("Maracatu 1")).not.toBeInTheDocument();
  });
});
