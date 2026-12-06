import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";

import {
  contractCustomers,
  registeredIpojuca,
  searchedCustomer,
} from "./contract-fixtures";
import {
  chosenCustomer,
  fields,
  problem,
  recordRequests,
  retype,
  showContractForm,
  stubRegistration,
  stubSearch,
  withProposed,
} from "./contract-form-harness";

const notFound = withProposed({
  customer: { outcome: "not_found", match: null, options: [] },
});

const needsChoice = withProposed({
  customer: {
    outcome: "needs_choice",
    match: null,
    options: [contractCustomers.sobral, contractCustomers.ipojuca],
  },
});

const found =
  (...indexes: number[]) =>
  () =>
    HttpResponse.json({ customers: indexes.map(searchedCustomer) });

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

afterEach(() => {
  server.events.removeAllListeners();
});

function searchTexts(requests: Request[]) {
  return requests.map(({ url }) => new URL(url).searchParams.get("q"));
}

describe("choosing the contract customer", () => {
  it("starts with the confirmed customer chosen", async () => {
    await showContractForm();

    expect(chosenCustomer()).toHaveTextContent(
      "Construções Ipojuca S.A. · código C0093 · CNPJ 39.098.671/0001-72",
    );
    expect(
      screen.getByRole("radio", { name: /Construções Ipojuca S\.A\./ }),
    ).toBeChecked();
  });

  it("offers the options in order, none chosen, and announces the choice", async () => {
    const requests = recordRequests();
    const { actor } = await showContractForm(needsChoice);
    const radios = within(fields.customer()).getAllByRole("radio");

    expect(radios).toHaveLength(2);
    expect(radios[0]).toHaveAccessibleName(/Construções Sobral S\.A\./);
    expect(radios.some((radio) => (radio as HTMLInputElement).checked)).toBe(
      false,
    );
    expect(chosenCustomer()).toBeFalsy();

    await actor.click(radios[1]!);

    expect(chosenCustomer()).toHaveTextContent("Construções Ipojuca S.A.");
    expect(chosenCustomer()).not.toHaveTextContent("Construções Sobral S.A.");
    expect(radios[1]).toHaveFocus();
    expect(requests).toEqual(["POST /api/v1/triage"]);
  });

  it("searches once, 300 ms after typing stops, and offers the results", async () => {
    const requests = stubSearch(found(2, 1));
    const { actor } = await showContractForm(notFound);

    await actor.type(fields.search(), "Ipojuca");
    expect(requests).toHaveLength(0);

    const options = await within(fields.customer()).findAllByRole("radio");
    expect(searchTexts(requests)).toEqual(["Ipojuca"]);
    expect(options[0]).toHaveAccessibleName(/Searched Customer 2/);
    expect(options[1]).toHaveAccessibleName(/Searched Customer 1/);
    expect(options[0]).toHaveAccessibleName(/Ativo/);
    expect(options[0]).toHaveAccessibleName(/código C0002/);
  });

  it("searches the trimmed text", async () => {
    const requests = stubSearch(found(1));
    const { actor } = await showContractForm(notFound);

    await actor.type(fields.search(), "  Ipojuca ");

    await waitFor(() => expect(searchTexts(requests)).toEqual(["Ipojuca"]));
  });

  it("asks for 2 characters and sends nothing for one", async () => {
    const requests = stubSearch(found(1));
    const { actor } = await showContractForm(notFound);

    await actor.type(fields.search(), "I");
    await pause(400);

    expect(
      screen.getByText("Digite pelo menos 2 caracteres."),
    ).toBeInTheDocument();
    expect(requests).toHaveLength(0);
  });

  it("searches at once on Enter and does not save the contract", async () => {
    const all = recordRequests();
    const requests = stubSearch(found(1));
    const { actor } = await showContractForm(notFound);

    await actor.type(fields.search(), "Ipo");
    const pressedAt = performance.now();
    await actor.keyboard("{Enter}");

    await waitFor(() => expect(requests).toHaveLength(1));
    expect(performance.now() - pressedAt).toBeLessThan(250);
    await pause(400);
    expect(requests).toHaveLength(1);
    expect(all).not.toContain("POST /api/v1/contracts");
  });

  it("limits the search text to 100 characters", async () => {
    await showContractForm(notFound);

    expect(fields.search()).toHaveAttribute("maxLength", "100");
  });

  it("says when the search is pending and when it finds nothing", async () => {
    let answer: () => void = () => {};
    stubSearch(
      () =>
        new Promise<Response>((resolve) => {
          answer = () => resolve(HttpResponse.json({ customers: [] }));
        }),
    );
    const { actor } = await showContractForm(notFound);

    await actor.type(fields.search(), "Zz{Enter}");

    expect(await screen.findByText("Buscando clientes…")).toBeInTheDocument();
    answer();
    expect(
      await screen.findByText("Nenhum cliente encontrado."),
    ).toBeInTheDocument();
  });

  it("offers a retry after a failed search and keeps the form", async () => {
    const requests = stubSearch(problem(500), found(1));
    const { actor } = await showContractForm(notFound);
    await retype(actor, fields.number(), "CF-2025-020");

    await actor.type(fields.search(), "Ipojuca{Enter}");

    expect(
      await screen.findByText("Não foi possível buscar clientes."),
    ).toBeInTheDocument();
    expect(fields.number()).toHaveValue("CF-2025-020");

    await actor.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(
      await within(fields.customer()).findByRole("radio", {
        name: /Searched Customer 1/,
      }),
    ).toBeInTheDocument();
    expect(requests).toHaveLength(2);
    expect(document.body).not.toHaveTextContent("SERVER");
  });

  it.each([401, 403])(
    "checks the session again when the search answers %i",
    async (status) => {
      stubSearch(problem(status));
      const { actor, onUnauthorized } = await showContractForm(notFound);

      await actor.type(fields.search(), "Ipojuca{Enter}");

      await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
    },
  );

  it("shows only the last customer chosen", async () => {
    stubSearch(found(7));
    const { actor } = await showContractForm();

    await actor.type(fields.search(), "Searched{Enter}");
    await actor.click(
      await within(fields.customer()).findByRole("radio", {
        name: /Searched Customer 7/,
      }),
    );

    expect(chosenCustomer()).toHaveTextContent("Searched Customer 7");
    expect(chosenCustomer()).not.toHaveTextContent("Construções Ipojuca S.A.");
  });

  it("keeps the chosen customer after another search", async () => {
    stubSearch(found(7), found(8));
    const { actor } = await showContractForm(notFound);
    await actor.type(fields.search(), "First{Enter}");
    await actor.click(
      await within(fields.customer()).findByRole("radio", {
        name: /Searched Customer 7/,
      }),
    );

    await retype(actor, fields.search(), "Second{Enter}");
    await within(fields.customer()).findByRole("radio", {
      name: /Searched Customer 8/,
    });

    expect(chosenCustomer()).toHaveTextContent("Searched Customer 7");
  });

  it("sends no request other than the search when choosing", async () => {
    const all = recordRequests();
    stubSearch(found(7));
    const { actor } = await showContractForm(notFound);

    await actor.type(fields.search(), "Searched{Enter}");
    await actor.click(
      await within(fields.customer()).findByRole("radio", {
        name: /Searched Customer 7/,
      }),
    );

    expect(all).toEqual(["POST /api/v1/triage", "GET /api/v1/customers"]);
  });

  it("saves the chosen search result as the customer of the contract", async () => {
    stubSearch(found(7));
    const registrations = stubRegistration(() =>
      HttpResponse.json(registeredIpojuca, { status: 201 }),
    );
    const { actor } = await showContractForm(notFound);

    await actor.type(fields.search(), "Searched{Enter}");
    await actor.click(
      await within(fields.customer()).findByRole("radio", {
        name: /Searched Customer 7/,
      }),
    );
    await actor.click(fields.save());

    await waitFor(() => expect(registrations).toHaveLength(1));
    expect(await registrations[0]!.json()).toMatchObject({
      customerId: searchedCustomer(7).id,
    });
  });
});

describe("a search that finds an offered customer again", () => {
  it("keeps the offered radio checked", async () => {
    stubSearch(() =>
      HttpResponse.json({
        customers: [{ ...contractCustomers.ipojuca, status: "ACTIVE" }],
      }),
    );
    const { actor } = await showContractForm();

    await actor.type(fields.search(), "Ipojuca{Enter}");
    await waitFor(() =>
      expect(within(fields.customer()).getAllByRole("radio")).toHaveLength(2),
    );

    expect(within(fields.customer()).getAllByRole("radio")[0]).toBeChecked();
  });
});
