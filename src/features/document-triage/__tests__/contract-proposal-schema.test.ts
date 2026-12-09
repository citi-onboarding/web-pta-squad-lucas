import { describe, expect, it } from "vitest";

import { triageResultSchema } from "../types/triage";
import {
  contractProposals,
  contractResult,
  emptyProposal,
} from "./contract-fixtures";
import { triageResult } from "./fixtures";

const ipojuca = contractProposals.ipojuca;

function accepts(value: unknown) {
  return triageResultSchema.safeParse(value).success;
}

function withAsWritten(overrides: Record<string, unknown>) {
  return {
    ...contractResult(),
    contractProposal: {
      ...ipojuca,
      asWritten: { ...ipojuca.asWritten, ...overrides },
    },
  };
}

function withProposed(overrides: Record<string, unknown>) {
  return {
    ...contractResult(),
    contractProposal: {
      ...ipojuca,
      proposed: { ...ipojuca.proposed, ...overrides },
    },
  };
}

function withWarnings(warnings: unknown[]) {
  return {
    ...contractResult(),
    contractProposal: { ...ipojuca, warnings },
  };
}

const asWrittenTexts = [
  "number",
  "customerName",
  "customerCnpj",
  "signingDate",
  "start",
  "end",
  "term",
  "noticePeriod",
  "paymentTerms",
  "minMonthlyVolume",
  "renewal",
];

const warningCodes = [
  "missing",
  "not_converted",
  "end_date_from_term",
  "start_date_from_signing",
  "amendment_applied",
  "amendment_order_uncertain",
  "end_before_start",
];

const warningFields = [
  "number",
  "customer",
  "startDate",
  "endDate",
  "noticeDays",
  "paymentTerms",
  "minVolumeCents",
  null,
];

const amendment = {
  signingDate: "3 de novembro de 2026",
  end: "15 de maio de 2027",
  minMonthlyVolume: "R$ 55.000,00",
};

describe("contractProposal in the triage answer", () => {
  it.each(Object.entries(contractProposals))(
    "parses the %s proposal unchanged",
    (_, proposal) => {
      const answer = contractResult(proposal);

      expect(triageResultSchema.parse(answer)).toEqual(answer);
    },
  );

  it("parses a proposal whose every nullable value is null", () => {
    const answer = contractResult(emptyProposal);

    expect(triageResultSchema.parse(answer)).toEqual(answer);
  });

  it.each(["order", "other"])(
    "accepts %s with contractProposal null",
    (classification) => {
      expect(accepts({ ...triageResult, classification })).toBe(true);
    },
  );

  it("rejects an answer without contractProposal", () => {
    const withoutProposal = Object.fromEntries(
      Object.entries(contractResult()).filter(
        ([key]) => key !== "contractProposal",
      ),
    );

    expect(accepts(withoutProposal)).toBe(false);
    expect(accepts({ ...triageResult, contractProposal: undefined })).toBe(
      false,
    );
  });

  it("rejects a contract with contractProposal null", () => {
    expect(accepts({ ...contractResult(), contractProposal: null })).toBe(
      false,
    );
  });

  it.each(["order", "other"])(
    "rejects a proposal for the classification %s",
    (classification) => {
      expect(accepts({ ...contractResult(), classification })).toBe(false);
    },
  );

  it.each(["asWritten", "proposed", "warnings"])(
    "rejects a proposal without %s",
    (field) => {
      const proposal = Object.fromEntries(
        Object.entries(ipojuca).filter(([key]) => key !== field),
      );

      expect(accepts({ ...contractResult(), contractProposal: proposal })).toBe(
        false,
      );
    },
  );
});

describe("asWritten", () => {
  it.each(asWrittenTexts)("accepts a null %s", (field) => {
    expect(accepts(withAsWritten({ [field]: null }))).toBe(true);
  });

  it.each(asWrittenTexts)("accepts a %s of 500 characters", (field) => {
    expect(accepts(withAsWritten({ [field]: "a".repeat(500) }))).toBe(true);
  });

  it.each(asWrittenTexts)("rejects a %s of 501 characters", (field) => {
    expect(accepts(withAsWritten({ [field]: "a".repeat(501) }))).toBe(false);
  });

  it.each(asWrittenTexts)("rejects an asWritten without %s", (field) => {
    const texts = Object.fromEntries(
      Object.entries(ipojuca.asWritten).filter(([key]) => key !== field),
    );

    expect(
      accepts({
        ...contractResult(),
        contractProposal: { ...ipojuca, asWritten: texts },
      }),
    ).toBe(false);
  });

  it("rejects statesAutomaticRenewal that is not a boolean", () => {
    expect(accepts(withAsWritten({ statesAutomaticRenewal: "sim" }))).toBe(
      false,
    );
  });

  it("accepts 10 amendments with null texts", () => {
    const amendments = Array.from({ length: 10 }, () => ({
      signingDate: null,
      end: null,
      minMonthlyVolume: null,
    }));

    expect(accepts(withAsWritten({ amendments }))).toBe(true);
  });

  it("rejects 11 amendments", () => {
    const amendments = Array.from({ length: 11 }, () => amendment);

    expect(accepts(withAsWritten({ amendments }))).toBe(false);
  });

  it("rejects an amendment text of 501 characters", () => {
    expect(
      accepts(
        withAsWritten({ amendments: [{ ...amendment, end: "a".repeat(501) }] }),
      ),
    ).toBe(false);
  });
});

describe("proposed", () => {
  it.each([
    "number",
    "startDate",
    "endDate",
    "noticeDeadline",
    "noticeDays",
    "paymentTerms",
    "minVolumeCents",
  ])("accepts a null %s", (field) => {
    expect(accepts(withProposed({ [field]: null }))).toBe(true);
  });

  it.each([
    ["startDate", "2027-02-30"],
    ["endDate", "09/12/2026"],
    ["noticeDeadline", "2026-13-01"],
    ["startDate", "2026-12-09T00:00:00"],
  ])("rejects a %s that is not a calendar day: %s", (field, value) => {
    expect(accepts(withProposed({ [field]: value }))).toBe(false);
  });

  it.each([
    ["noticeDays", -1],
    ["noticeDays", 1.5],
    ["noticeDays", "15"],
    ["minVolumeCents", -1],
    ["minVolumeCents", 10.5],
    ["autoRenew", "false"],
    ["hasAmendment", null],
  ])("rejects a %s of %j", (field, value) => {
    expect(accepts(withProposed({ [field]: value }))).toBe(false);
  });

  it("accepts zero notice days and a zero amount", () => {
    expect(accepts(withProposed({ noticeDays: 0, minVolumeCents: 0 }))).toBe(
      true,
    );
  });

  it("rejects a confirmed customer without a match", () => {
    expect(
      accepts(
        withProposed({
          customer: { outcome: "confirmed", match: null, options: [] },
        }),
      ),
    ).toBe(false);
  });

  it("rejects a customer outcome outside the published list", () => {
    expect(
      accepts(
        withProposed({
          customer: { ...ipojuca.proposed.customer, outcome: "guessed" },
        }),
      ),
    ).toBe(false);
  });
});

describe("warnings", () => {
  it.each(warningCodes)("accepts the code %s", (code) => {
    expect(accepts(withWarnings([{ code, field: null }]))).toBe(true);
  });

  it.each(warningFields)("accepts the field %j", (field) => {
    expect(accepts(withWarnings([{ code: "missing", field }]))).toBe(true);
  });

  it("rejects an unknown warning code", () => {
    expect(
      accepts(withWarnings([{ code: "guessed_value", field: "number" }])),
    ).toBe(false);
  });

  it("rejects an unknown warning field", () => {
    expect(
      accepts(withWarnings([{ code: "missing", field: "noticeDeadline" }])),
    ).toBe(false);
  });

  it("rejects a warning without its field", () => {
    expect(accepts(withWarnings([{ code: "missing" }]))).toBe(false);
  });

  it("keeps the warnings in the order received", () => {
    const warnings = [
      { code: "amendment_applied", field: "minVolumeCents" },
      { code: "missing", field: "number" },
      { code: "amendment_order_uncertain", field: null },
    ];

    expect(
      triageResultSchema.parse(withWarnings(warnings)).contractProposal
        ?.warnings,
    ).toEqual(warnings);
  });
});

describe("customer ids of the proposal", () => {
  it("rejects a customer option whose id is not a UUID", () => {
    expect(
      accepts(
        withProposed({
          customer: {
            outcome: "needs_choice",
            match: null,
            options: [
              {
                id: "customer-1",
                erpId: "C0001",
                name: "Cliente",
                cnpj: "11222333000181",
              },
            ],
          },
        }),
      ),
    ).toBe(false);
  });
});
