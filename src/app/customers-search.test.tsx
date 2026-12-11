// Change s2-02-web-customer-search, cycle 1: the customer search on /clientes.
// Real routes with a simulated API. Customers are invented.
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import { advance, freezeTime, settle } from "./testing/app-harness";
import { createQueryClient } from "@/shared/lib/query/create-query-client";

import {
  expectNoServerText,
  failureReasons,
  handleSession,
  problem,
  renderAt,
  serverMessage,
  signInHeading,
  unauthorized,
} from "./testing/router-harness";

const fieldName = "Buscar cliente por nome, código ou CNPJ";
// The old length hint: there is no minimum any more, so it is never shown.
const hint = "Digite pelo menos 2 caracteres.";
const pending = "Buscando clientes…";
const failed = "Não foi possível buscar os clientes.";
const limitReached = "Mostrando 20 clientes. Refine a busca para ver outros.";
const listLimitReached = "Mostrando 100 clientes. Busque para ver os outros.";
const accentHint = "Digite os acentos como no cadastro.";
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

async function openSearch(
  path = "/clientes",
  role = "SELLER",
  queryClient?: ReturnType<typeof createQueryClient>,
) {
  const session = handleSession(role);
  const router = renderAt(path, queryClient);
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

// The list shown on open is an empty search; these are the typed ones.
const typed = (queries: string[]) => queries.filter(Boolean);

// Answers the list of the opening screen apart from the typed searches.
const handleTypedSearch = (
  respond: (q: string) => Response | Promise<Response>,
) =>
  handleSearch((q) =>
    q ? respond(q) : found(customer(9, { name: "Aroeira 9" })),
  );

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
  it("shows a labelled field in a search landmark", async () => {
    handleSearch();
    const { field } = await openSearch();

    expect(field).toHaveAttribute("maxlength", "100");
    expect(screen.getByRole("search")).toContainElement(field);
  });

  it("searches a single trimmed character 120 ms after typing stops, with no hint", async () => {
    const queries = handleSearch();
    const { field } = await openSearch();
    await findTable();
    freezeTime();

    change(field, " a ");
    await advance(119);
    await settle();
    expect(queries).toEqual([""]);

    await advance(1);
    await settle();
    expect(queries).toEqual(["", "a"]);
    expect(screen.queryByText(hint)).not.toBeInTheDocument();
  });

  it.each(["5", "%", "_", "\\"])(
    "searches the single character %j as typed",
    async (character) => {
      const queries = handleSearch();
      const { field } = await openSearch();
      await findTable();
      freezeTime();

      change(field, character);
      await advance(120);
      await settle();

      expect(queries).toEqual(["", character]);
      expect(screen.queryByText(hint)).not.toBeInTheDocument();
    },
  );

  // Characterization: spaces were already an empty text before this change.
  it("lists the customers at once, with no hint, when the text is only spaces", async () => {
    const queries = handleSearch();
    const { field, router } = await openSearch("/clientes?q=maracatu");
    await findTable();
    freezeTime();

    change(field, "   ");
    await advance(10);
    await settle();

    expect(router.state.location.search).toBe("");
    expect(queries).toEqual(["maracatu", ""]);
    expect(screen.queryByText(hint)).not.toBeInTheDocument();
  });

  it("searches the trimmed text once, 120 ms after typing stops", async () => {
    const queries = handleSearch();
    const { field } = await openSearch();
    await findTable();
    freezeTime();

    change(field, " mara");
    await advance(80);
    change(field, " maracatu ");
    await advance(119);
    await settle();
    expect(queries).toEqual([""]);

    await advance(1);
    await settle();
    expect(queries).toEqual(["", "maracatu"]);
  });

  it("searches at once on Enter, without a second request", async () => {
    const queries = handleSearch();
    const { field } = await openSearch();
    await findTable();
    freezeTime();

    change(field, "maracatu");
    fireEvent.submit(field.closest("form")!);
    await settle();
    expect(queries).toEqual(["", "maracatu"]);

    await advance(1_000);
    await settle();
    expect(queries).toEqual(["", "maracatu"]);
  });
  // Characterization: the Enter wiring existed before this test. The earlier
  // Enter test submits the form with `fireEvent`; this one presses the key.
  it("searches at once when the Enter key is pressed in the field", async () => {
    const queries = handleSearch();
    const { field, router } = await openSearch();
    const user = userEvent.setup();
    await findTable();

    change(field, "maracatu");
    field.focus();
    await user.keyboard("{Enter}");

    // Read without waiting: the 120 ms pause has not ended.
    expect(router.state.location.search).toBe("?q=maracatu");
    await waitFor(() => expect(queries).toEqual(["", "maracatu"]));
  });
});

describe("search results", () => {
  it("says that it is searching while the answer is pending", async () => {
    const answer = Promise.withResolvers<Response>();
    handleTypedSearch(() => answer.promise);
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
    ).toEqual(["Cliente", "CNPJ", "Cidade/UF", "Situação", "Abrir cliente"]);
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
      screen.getByText("2 clientes encontrados", {
        selector: "[role=status] p",
      }),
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
    expect(
      screen.getByText("1 cliente encontrado", { selector: "[role=status] p" }),
    ).toBeInTheDocument();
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
    handleTypedSearch((q) =>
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

// Characterization, not Red: it passed when it was written. It pins what is on
// screen while the answer to a new text is pending, so that removing the code
// that kept earlier results cannot change it.
describe("what is on screen while a new text is loading", () => {
  const placeholder = () =>
    document.querySelector('.animate-pulse[aria-hidden="true"]');

  async function expectPlaceholderOnly(earlier: string) {
    expect(await screen.findByText(pending)).toBeInTheDocument();
    expect(screen.queryByText(earlier)).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(placeholder()).not.toBeNull();
  }

  it("replaces the list by placeholder rows while a single character loads", async () => {
    const answer = Promise.withResolvers<Response>();
    handleSearch((q) =>
      q === "a" ? answer.promise : found(customer(9, { name: "Aroeira 9" })),
    );
    const { field } = await openSearch();
    expect(await screen.findByText("Aroeira 9")).toBeInTheDocument();

    change(field, "a");

    await expectPlaceholderOnly("Aroeira 9");
    answer.resolve(found(customer(2, { name: "Resposta a" })));
    expect(await screen.findByText("Resposta a")).toBeInTheDocument();
    expect(placeholder()).toBeNull();
  });

  it("replaces the results by placeholder rows while the character left loads", async () => {
    const answer = Promise.withResolvers<Response>();
    handleSearch((q) => (q === "m" ? answer.promise : found(customer(1))));
    const { field } = await openSearch("/clientes?q=maracatu");
    expect(await screen.findByText("Maracatu 1")).toBeInTheDocument();

    change(field, "m");

    await expectPlaceholderOnly("Maracatu 1");
    answer.resolve(found(customer(2, { name: "Mirim 2" })));
    expect(await screen.findByText("Mirim 2")).toBeInTheDocument();
  });

  it("replaces the results by placeholder rows while the list loads after the field is erased", async () => {
    const answer = Promise.withResolvers<Response>();
    handleSearch((q) => (q === "" ? answer.promise : found(customer(1))));
    const { field } = await openSearch("/clientes?q=maracatu");
    expect(await screen.findByText("Maracatu 1")).toBeInTheDocument();

    change(field, "");

    await expectPlaceholderOnly("Maracatu 1");
    answer.resolve(found(customer(9, { name: "Aroeira 9" })));
    expect(await screen.findByText("Aroeira 9")).toBeInTheDocument();
  });
});

describe("search states", () => {
  it("says that nothing was found and hints at accents", async () => {
    handleTypedSearch(() => found());
    const { field } = await openSearch();

    await typeText(field, "maracatu");

    expect(
      await screen.findByText("Nenhum cliente encontrado.", {
        selector: "p[role=status]",
      }),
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
    handleTypedSearch(() => many(19));
    const { field } = await openSearch();

    await typeText(field, "maracatu");

    expect(
      await screen.findByText("19 clientes encontrados", {
        selector: "[role=status] p",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText(limitReached)).not.toBeInTheDocument();
  });
  it("shows only the answer to the current text when an older answer arrives last", async () => {
    const older = Promise.withResolvers<Response>();
    const newer = Promise.withResolvers<Response>();
    const queries = handleTypedSearch((q) =>
      q === "maracatu" ? older.promise : newer.promise,
    );
    const { field } = await openSearch();

    change(field, "maracatu");
    fireEvent.submit(field.closest("form")!);
    await waitFor(() => expect(typed(queries)).toEqual(["maracatu"]));
    change(field, "surubim");
    fireEvent.submit(field.closest("form")!);
    await waitFor(() =>
      expect(typed(queries)).toEqual(["maracatu", "surubim"]),
    );

    newer.resolve(found(customer(2, { name: "Surubim 2" })));
    expect(await screen.findByText("Surubim 2")).toBeInTheDocument();
    older.resolve(found(customer(1, { name: "Maracatu 1" })));
    // Gives the older answer time to land, if it were going to.
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));

    expect(screen.queryByText("Maracatu 1")).not.toBeInTheDocument();
    expect(screen.getByText("Surubim 2")).toBeInTheDocument();
    expect(
      screen.getByText("1 cliente encontrado", { selector: "[role=status] p" }),
    ).toBeInTheDocument();
  });

  it("cancels the request for a text that is no longer searched", async () => {
    const signals = new Map<string, AbortSignal>();
    server.use(
      http.get(apiUrl("api/v1/customers"), ({ request }) => {
        const q = new URL(request.url).searchParams.get("q") ?? "";
        signals.set(q, request.signal);

        return q === "maracatu"
          ? new Promise<never>(() => {})
          : found(
              customer(2, { name: q === "surubim" ? "Surubim 2" : "Aroeira" }),
            );
      }),
    );
    const { field } = await openSearch();

    change(field, "maracatu");
    fireEvent.submit(field.closest("form")!);
    await waitFor(() => expect(signals.has("maracatu")).toBe(true));
    change(field, "surubim");
    fireEvent.submit(field.closest("form")!);

    expect(await screen.findByText("Surubim 2")).toBeInTheDocument();
    await waitFor(() => expect(signals.get("maracatu")?.aborted).toBe(true));
    expect(signals.get("surubim")?.aborted).toBe(false);
  });
});

describe("search failures", () => {
  it.each([
    [
      "a server error",
      () => problem(500, serverMessage),
      failureReasons.server,
    ],
    [
      "a connection error",
      () => HttpResponse.error(),
      failureReasons.connection,
    ],
  ])(
    "shows a safe reason after %s and searches again on request",
    async (_label, failure, reason) => {
      let isDown = true;
      handleTypedSearch(() => (isDown ? failure() : found(customer(1))));
      const { field } = await openSearch();

      await typeText(field, "maracatu");

      expect(await screen.findByText(failed)).toBeInTheDocument();
      expect(screen.getByText(reason)).toBeInTheDocument();
      expectNoServerText();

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
    const queries = handleTypedSearch(() => problem(400, serverMessage));
    const { field } = await openSearch();

    await typeText(field, "maracatu");

    expect(
      await screen.findByText("Altere o texto e tente novamente."),
    ).toBeInTheDocument();
    expect(screen.getByText(failed)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: retry }),
    ).not.toBeInTheDocument();
    expectNoServerText();
    expect(typed(queries)).toHaveLength(1);
  });

  it("checks the session again after a 401 and goes to the sign-in", async () => {
    handleSearch();
    const { field, router, session } = await openSearch();
    await findTable();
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
    handleTypedSearch(() => problem(403, serverMessage));
    const { field, identityRequests } = await openSearch();
    const checks = identityRequests.length;

    await typeText(field, "maracatu");

    expect(await screen.findByText(noAccess)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expectNoServerText();
    await waitFor(() =>
      expect(identityRequests.length).toBeGreaterThan(checks),
    );
  });

  describe("retry in flight", () => {
    // The first request and its single automatic retry fail; later ones wait
    // for the test to answer them.
    async function failThenHold(failAgain = false) {
      const held = Promise.withResolvers<void>();
      let isDown = true;
      const queries = handleTypedSearch(async () => {
        if (!isDown) {
          await held.promise;

          if (!failAgain) {
            return found(customer(1));
          }
        }

        return problem(500, serverMessage);
      });
      const { field } = await openSearch();

      await typeText(field, "maracatu");
      const action = await screen.findByRole("button", { name: retry });
      isDown = false;

      return { action, held, queries };
    }

    it("keeps the failure and the focus on the action until the answer comes", async () => {
      const { action, held } = await failThenHold();
      const user = userEvent.setup();

      action.focus();
      await user.keyboard("{Enter}");

      expect(await screen.findByText(pending)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: retry })).toBe(action);
      expect(action).toHaveFocus();
      expect(action).toHaveAttribute("aria-disabled", "true");
      expect(screen.getByText(failed)).toBeInTheDocument();
      expect(screen.getByText(failureReasons.server)).toBeInTheDocument();
      expectNoServerText();

      held.resolve();
      expect(await findTable()).toBeInTheDocument();
      expect(screen.queryByText(failed)).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: retry }),
      ).not.toBeInTheDocument();
    });

    it("makes no second request when the action is activated again in flight", async () => {
      const { action, held, queries } = await failThenHold();
      const user = userEvent.setup();
      await user.click(action);
      await screen.findByText(pending);
      await waitFor(() => expect(typed(queries)).toHaveLength(3));
      // Still the action the person pressed, not one that was replaced.
      expect(action).toBeInTheDocument();

      await user.click(action);
      await user.keyboard("{Enter}");
      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

      expect(typed(queries)).toHaveLength(3);
      held.resolve();
      expect(await findTable()).toBeInTheDocument();
    });

    it("gives the action back, still focused, when the retry fails again", async () => {
      const { action, held } = await failThenHold(true);
      const user = userEvent.setup();
      await user.click(action);
      await screen.findByText(pending);

      held.resolve();

      await waitFor(() => expect(screen.queryByText(pending)).toBeNull());
      expect(screen.getByRole("button", { name: retry })).toBe(action);
      expect(action).toHaveFocus();
      expect(action).not.toHaveAttribute("aria-disabled", "true");
      expect(screen.getByText(failed)).toBeInTheDocument();
    });
  });

  // Characterization, written after the Green: it passed when written. The
  // retry fails differently, so the reason shows which failure is on screen.
  it("characterization: replaces the reason when the retry fails differently", async () => {
    let isOffline = false;
    handleTypedSearch(() =>
      isOffline ? HttpResponse.error() : problem(500, serverMessage),
    );
    const { field } = await openSearch();
    await typeText(field, "maracatu");
    const action = await screen.findByRole("button", { name: retry });
    isOffline = true;

    await userEvent.setup().click(action);

    expect(
      await screen.findByText(failureReasons.connection),
    ).toBeInTheDocument();
    expect(screen.queryByText(failureReasons.server)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: retry })).toBe(action);
    expect(action).toHaveFocus();
  });

  // Characterization, written after the Green: it passed when written. No one
  // presses the retry: coming back to a text that had results and then failed
  // asks again by itself.
  it("characterization: says it is searching when a failed text is asked again by itself", async () => {
    const held = Promise.withResolvers<void>();
    let phase: "up" | "down" | "held" = "up";
    handleSearch(async (q) => {
      if (q !== "maracatu" || phase === "up") {
        return found(customer(q.length));
      }

      if (phase === "held") {
        await held.promise;

        return found(customer(q.length));
      }

      return problem(500, serverMessage);
    });
    const queryClient = createQueryClient();
    queryClient.setDefaultOptions({ queries: { staleTime: 0, retry: 1 } });
    const { field } = await openSearch("/clientes", "SELLER", queryClient);
    await typeText(field, "maracatu");
    expect(await screen.findByText("Maracatu 8")).toBeInTheDocument();
    change(field, "surubim");
    expect(await screen.findByText("Maracatu 7")).toBeInTheDocument();
    phase = "down";
    change(field, "maracatu");
    expect(await screen.findByText(failed)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(pending)).toBeNull());
    change(field, "surubim");
    expect(await screen.findByText("Maracatu 7")).toBeInTheDocument();
    phase = "held";

    change(field, "maracatu");

    expect(await screen.findByText(failed)).toBeInTheDocument();
    expect(screen.getByText(pending)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: retry })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    held.resolve();
    expect(await screen.findByText("Maracatu 8")).toBeInTheDocument();
    expect(screen.queryByText(failed)).not.toBeInTheDocument();
  });

  describe("refused while results are shown", () => {
    // Every search asks the server again, so an answered text can fail later.
    function freshQueryClient() {
      const queryClient = createQueryClient();
      queryClient.setDefaultOptions({ queries: { staleTime: 0, retry: 1 } });

      return queryClient;
    }

    it("shows no earlier row after a 403 for another text", async () => {
      let isRefused = false;
      handleSearch(() =>
        isRefused ? problem(403, serverMessage) : found(customer(1)),
      );
      const { field } = await openSearch();
      await typeText(field, "maracatu");
      expect(await screen.findByText("Maracatu 1")).toBeInTheDocument();

      isRefused = true;
      change(field, "surubim");

      expect(await screen.findByText(noAccess)).toBeInTheDocument();
      expect(screen.queryByText("Maracatu 1")).not.toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      expectNoServerText();
    });

    it("shows no earlier row after a 403 for a text that was answered before", async () => {
      let isRefused = false;
      handleSearch((q) =>
        isRefused ? problem(403, serverMessage) : found(customer(q.length)),
      );
      const { field } = await openSearch(
        "/clientes",
        "SELLER",
        freshQueryClient(),
      );
      await typeText(field, "maracatu");
      expect(await screen.findByText("Maracatu 8")).toBeInTheDocument();
      change(field, "surubim");
      expect(await screen.findByText("Maracatu 7")).toBeInTheDocument();

      isRefused = true;
      change(field, "maracatu");

      expect(await screen.findByText(noAccess)).toBeInTheDocument();
      expect(screen.queryByText("Maracatu 8")).not.toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      expectNoServerText();
    });

    // Characterization of a 401 while the session still holds (a stale cookie
    // seen by one request): it passed when written. The screen shows no row,
    // asks the session again and offers a retry.
    it("characterization: shows no earlier row after a 401 and checks the session", async () => {
      let isRefused = false;
      handleSearch((q) =>
        isRefused ? unauthorized() : found(customer(q.length)),
      );
      const { field, identityRequests } = await openSearch(
        "/clientes",
        "SELLER",
        freshQueryClient(),
      );
      await typeText(field, "maracatu");
      expect(await screen.findByText("Maracatu 8")).toBeInTheDocument();
      change(field, "surubim");
      expect(await screen.findByText("Maracatu 7")).toBeInTheDocument();
      const checks = identityRequests.length;

      isRefused = true;
      change(field, "maracatu");

      expect(await screen.findByText(failed)).toBeInTheDocument();
      expect(screen.queryByText("Maracatu 8")).not.toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      await waitFor(() =>
        expect(identityRequests.length).toBeGreaterThan(checks),
      );
    });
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
    handleTypedSearch(() => found(customer(1)));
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
    expect(await screen.findByText("Aroeira 9")).toBeInTheDocument();
    expect(screen.queryByText("Maracatu 1")).not.toBeInTheDocument();
  });
});

describe("page text and the list on open", () => {
  it("shows the title, the subtitle, the section and the placeholder", async () => {
    handleSearch();
    const { field } = await openSearch();

    expect(
      screen.getByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Consulte o cadastro e a situação comercial dos clientes.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Consulta de clientes" }),
    ).toBeInTheDocument();
    expect(field).toHaveAttribute(
      "placeholder",
      "Buscar por nome, código ou CNPJ",
    );
  });

  it("lists the customers on open, with their count and no hint", async () => {
    const queries = handleSearch(() => found(customer(1), customer(2)));
    await openSearch();

    const table = await findTable();
    expect(within(table).getAllByRole("row")).toHaveLength(3);
    expect(
      screen.getByText("2 clientes encontrados", {
        selector: "[role=status] p",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText(hint)).not.toBeInTheDocument();
    expect(screen.queryByText("Encontre um cliente")).not.toBeInTheDocument();
    expect(queries).toEqual([""]);
  });

  it("filters the list by the typed text and returns to it when erased", async () => {
    const queries = handleTypedSearch(() => found(customer(1)));
    const { field, router } = await openSearch();
    expect(await screen.findByText("Aroeira 9")).toBeInTheDocument();

    await typeText(field, "maracatu");
    expect(await screen.findByText("Maracatu 1")).toBeInTheDocument();
    expect(screen.queryByText("Aroeira 9")).not.toBeInTheDocument();

    await userEvent.setup().clear(field);
    expect(await screen.findByText("Aroeira 9")).toBeInTheDocument();
    expect(screen.queryByText("Maracatu 1")).not.toBeInTheDocument();
    expect(router.state.location.search).toBe("");
    expect(typed(queries)).toEqual(["maracatu"]);
  });

  it("shows the answer to a single character, not the list, once it is searched", async () => {
    const queries = handleTypedSearch((q) =>
      found(customer(2, { name: `Resposta ${q}` })),
    );
    const { field } = await openSearch();
    expect(await screen.findByText("Aroeira 9")).toBeInTheDocument();

    await typeText(field, "a");

    expect(await screen.findByText("Resposta a")).toBeInTheDocument();
    expect(screen.queryByText("Aroeira 9")).not.toBeInTheDocument();
    expect(screen.queryByText(hint)).not.toBeInTheDocument();
    expect(typed(queries)).toEqual(["a"]);
  });

  it("searches the character left when the text is erased to one character", async () => {
    const queries = handleSearch((q) =>
      q === "m" ? found(customer(2, { name: "Mirim 2" })) : found(customer(1)),
    );
    const { field } = await openSearch("/clientes?q=maracatu");
    expect(await findTable()).toBeInTheDocument();

    change(field, "m");

    expect(await screen.findByText("Mirim 2")).toBeInTheDocument();
    expect(screen.queryByText("Maracatu 1")).not.toBeInTheDocument();
    expect(screen.queryByText(hint)).not.toBeInTheDocument();
    expect(queries).toEqual(["maracatu", "m"]);
  });

  it("searches a one-character ?q= when the page opens", async () => {
    const queries = handleSearch();
    await openSearch("/clientes?q=m");

    expect(await findTable()).toBeInTheDocument();
    expect(screen.queryByText(hint)).not.toBeInTheDocument();
    expect(queries).toEqual(["m"]);
  });

  it("empties and focuses the field with Limpar busca and shows the list", async () => {
    const queries = handleTypedSearch(() => found(customer(1)));
    const { field } = await openSearch("/clientes?q=maracatu");
    expect(await screen.findByText("Maracatu 1")).toBeInTheDocument();

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Limpar busca" }));

    expect(field).toHaveValue("");
    expect(field).toHaveFocus();
    expect(await screen.findByText("Aroeira 9")).toBeInTheDocument();
    expect(screen.queryByText("Maracatu 1")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Limpar busca" }),
    ).not.toBeInTheDocument();
    expect(queries).toEqual(["maracatu", ""]);
  });

  it("says that nothing was found, without the accent hint, for an empty list", async () => {
    handleSearch(() => found());
    await openSearch();

    expect(
      await screen.findByText("Nenhum cliente encontrado.", {
        selector: "p[role=status]",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText(accentHint)).not.toBeInTheDocument();
  });

  it("says that the list was cut when 100 customers come back", async () => {
    handleSearch(() => many(100));
    await openSearch();

    expect(await screen.findByText(listLimitReached)).toBeInTheDocument();
  });

  it("does not say that a list of 20 customers was cut", async () => {
    handleSearch(() => many(20));
    await openSearch();
    await findTable();

    expect(screen.queryByText(limitReached)).not.toBeInTheDocument();
    expect(screen.queryByText(listLimitReached)).not.toBeInTheDocument();
  });

  it("offers Limpar busca only when the field has text", async () => {
    handleSearch();
    const { field } = await openSearch();

    expect(
      screen.queryByRole("button", { name: "Limpar busca" }),
    ).not.toBeInTheDocument();
    change(field, "ma");
    expect(
      screen.getByRole("button", { name: "Limpar busca" }),
    ).toBeInTheDocument();
  });
});

describe("result rows", () => {
  it("shows the code below the name, named Código for assistive technology", async () => {
    handleSearch(() => found(customer(2)));
    await openSearch("/clientes?q=maracatu");

    const row = within(await findTable()).getAllByRole("row")[1]!;
    const link = within(row).getByRole("link", { name: "Maracatu 2" });
    const code = within(row).getByText("C0002");
    expect(code).toHaveTextContent("Código: C0002");
    expect(
      link.compareDocumentPosition(code) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(link.closest("td")).toBe(code.closest("td"));
    expect(within(row).getByText("Código:", { exact: false })).toHaveClass(
      "sr-only",
    );
  });

  it("hides the decorative status dot from assistive technology", async () => {
    handleSearch(() => found(customer(1)));
    await openSearch("/clientes?q=maracatu");

    const cell = within(await findTable()).getByRole("cell", { name: "Ativo" });
    const dots = cell.querySelectorAll('[aria-hidden="true"]');
    expect(dots).toHaveLength(1);
    expect(dots[0]).toHaveTextContent("");
  });

  it("shows the count in the section header", async () => {
    handleSearch(() => found(customer(1), customer(2)));
    await openSearch("/clientes?q=maracatu");
    await findTable();

    const header = screen
      .getByRole("heading", { level: 2, name: "Consulta de clientes" })
      .closest("div")!.parentElement!;
    expect(header).toHaveTextContent("2 clientes encontrados");
  });

  it("shows the count of one customer in the header as 1 cliente encontrado", async () => {
    handleSearch(() => found(customer(1)));
    await openSearch("/clientes?q=maracatu");
    await findTable();

    const header = screen
      .getByRole("heading", { level: 2, name: "Consulta de clientes" })
      .closest("div")!.parentElement!;
    expect(header).toHaveTextContent("1 cliente encontrado");
  });

  it("opens the card when the row is clicked outside the link, and Voltar à busca returns to the same text", async () => {
    handleSearch(() => found(customer(1)));
    server.use(
      http.get(apiUrl("api/v1/customers/:id"), () =>
        HttpResponse.json({
          ...customer(1),
          erpSellerName: null,
          credit: {
            limitCents: 1_000_000,
            openCents: 0,
            overdueCents: 0,
            availableCents: 1_000_000,
          },
          overdueReceivables: [],
          erpRefreshedAt: "2026-12-10T15:30:00.000Z",
          newOrder: { allowed: true, reason: null },
          risk: null,
        }),
      ),
    );
    const { router } = await openSearch("/clientes?q=maracatu");
    const row = within(await findTable()).getAllByRole("row")[1]!;
    const user = userEvent.setup();

    await user.click(within(row).getByText("Recife/PE"));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Maracatu 1" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(
      "/clientes/00000000-0000-4000-8000-000000000001",
    );

    await user.click(screen.getByRole("link", { name: "Voltar à busca" }));

    expect(
      await screen.findByRole("searchbox", { name: fieldName }),
    ).toHaveValue("maracatu");
    expect(router.state.location.pathname).toBe("/clientes");
  });

  it("shows no seller information to a role outside the list, even for a customer without a seller", async () => {
    handleSearch(() => found(customer(1), customer(2, { seller: null })));
    await openSearch("/clientes?q=maracatu", "SELLER");

    const table = await findTable();
    expect(
      within(table).queryByRole("columnheader", { name: "Vendedor" }),
    ).not.toBeInTheDocument();
    expect(table).not.toHaveTextContent("Patrícia Lins");
    expect(table).not.toHaveTextContent("Sem vendedor");
  });
});

describe("pending rows and retry indicator", () => {
  it("shows placeholder rows hidden from assistive technology while searching", async () => {
    const answer = Promise.withResolvers<Response>();
    handleSearch(() => answer.promise);
    await openSearch("/clientes?q=maracatu");

    expect(await screen.findByText(pending)).toBeInTheDocument();
    const placeholder = document.querySelector(
      '.animate-pulse[aria-hidden="true"]',
    )!;
    expect(placeholder).not.toBeNull();
    expect(placeholder.children.length).toBeGreaterThan(0);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    answer.resolve(found(customer(1)));
    expect(await findTable()).toBeInTheDocument();
    expect(
      document.querySelector('.animate-pulse[aria-hidden="true"]'),
    ).toBeNull();
  });

  it("shows a turning indicator on the retry action only while the retry is in flight", async () => {
    const held = Promise.withResolvers<void>();
    let isDown = true;
    handleSearch(async () => {
      if (!isDown) {
        await held.promise;

        return found(customer(1));
      }

      return problem(500, serverMessage);
    });
    await openSearch("/clientes?q=maracatu");
    const action = await screen.findByRole("button", { name: retry });
    const spinner = () => action.querySelector(".animate-spin");
    expect(spinner()).toBeNull();
    isDown = false;

    await userEvent.setup().click(action);

    await waitFor(() => expect(spinner()).not.toBeNull());
    expect(spinner()).toHaveAttribute("aria-hidden", "true");
    held.resolve();
    expect(await findTable()).toBeInTheDocument();
  });
});
