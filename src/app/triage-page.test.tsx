import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { contractResult } from "@/features/document-triage/__tests__/contract-fixtures";
import { triageResult } from "@/features/document-triage/__tests__/fixtures";
import { server } from "@/shared/testing/msw/server";
import { apiUrl } from "@/shared/testing/test-api-client";

import {
  buildUser,
  expectSignedOut,
  handleIdentity,
  handleSession,
  renderAt,
  unauthorized,
} from "./testing/router-harness";

const TRIAGE_URL = apiUrl("api/v1/triage");

function handleTriage(respond: () => Response) {
  const requests: Request[] = [];

  server.use(
    http.post(TRIAGE_URL, ({ request }) => {
      requests.push(request.clone());

      return respond();
    }),
  );

  return requests;
}

const fileInput = () =>
  document.querySelector<HTMLInputElement>('input[type="file"]');

async function findHeading() {
  return screen.findByRole("heading", {
    level: 1,
    name: "Triagem de documentos",
  });
}

async function sendPdf() {
  await findHeading();
  expect(fileInput(), "the file choice is shown").not.toBeNull();
  const actor = userEvent.setup();

  await actor.upload(
    fileInput()!,
    new File(["%PDF-1.7 test"], "order.pdf", { type: "application/pdf" }),
  );
  await actor.click(within(fileInput()!.closest("form")!).getByRole("button"));
}

describe("role-based access to /triagem", () => {
  it.each(["SELLER", "MANAGER"])(
    "shows the triage screen to %s",
    async (role) => {
      handleIdentity(() => HttpResponse.json(buildUser(role)));

      renderAt("/triagem");

      await findHeading();
      expect(screen.queryByText("Em construção")).toBeNull();
      expect(fileInput()).not.toBeNull();
      expect(
        within(fileInput()!.closest("form")!).getByRole("button"),
      ).toBeInTheDocument();
    },
  );

  it.each(["FINANCE", "ADMIN"])(
    "refuses %s without a file choice or a request",
    async (role) => {
      handleIdentity(() => HttpResponse.json(buildUser(role)));
      const requests = handleTriage(() => HttpResponse.json(triageResult));

      renderAt("/triagem");

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeInTheDocument();
      expect(fileInput()).toBeNull();
      expect(requests).toHaveLength(0);
    },
  );
});

describe("/triagem route", () => {
  it("sends the triage with the session cookie", async () => {
    handleSession("SELLER");
    const requests = handleTriage(() => HttpResponse.json(triageResult));
    renderAt("/triagem");

    await sendPdf();

    expect(await screen.findByText(triageResult.reason)).toBeInTheDocument();
    expect(requests[0]?.credentials).toBe("include");
    expect(requests[0]?.headers.get("Authorization")).toBeNull();
  });

  it("goes to sign-in when the session has ended", async () => {
    const { session } = handleSession("SELLER");
    handleTriage(() => {
      session.active = false;

      return unauthorized();
    });
    const router = renderAt("/triagem");

    await sendPdf();

    await expectSignedOut(router);
  });

  it("is empty after leaving and returning, without repeating the request", async () => {
    handleSession("SELLER");
    const requests = handleTriage(() => HttpResponse.json(triageResult));
    const router = renderAt("/triagem");
    await sendPdf();
    await screen.findByText(triageResult.reason);

    await act(() => router.navigate("/clientes"));
    await screen.findByRole("heading", { level: 1, name: "Clientes" });
    await act(() => router.navigate("/triagem"));
    await findHeading();

    expect(screen.queryByText(triageResult.reason)).toBeNull();
    expect(fileInput()?.files).toHaveLength(0);
    expect(requests).toHaveLength(1);
  });
});

describe("contract proposal on /triagem", () => {
  const sellerNotice =
    "Somente o gerente comercial pode cadastrar este contrato.";

  it.each([
    ["SELLER", true],
    ["MANAGER", false],
  ])("shows the seller's notice to %s: %s", async (role, isShown) => {
    handleSession(role);
    handleTriage(() => HttpResponse.json(contractResult()));
    renderAt("/triagem");

    await sendPdf();

    await screen.findByRole("heading", {
      name: "Proposta de cadastro do contrato",
    });
    expect(screen.queryByText(sellerNotice) !== null).toBe(isShown);
  });
});
