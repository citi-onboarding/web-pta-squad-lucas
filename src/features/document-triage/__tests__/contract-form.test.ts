import { describe, expect, it } from "vitest";

import {
  buildRegistrationBody,
  checkContractForm,
  formValuesFromProposal,
  hasFormChanged,
} from "../lib/contract-form";
import type { ContractFormValues } from "../lib/contract-form";
import { contractProposalSchema } from "../types/contract-proposal";
import { contractRegistrationBodySchema } from "../types/contract-registration";
import {
  contractCustomers,
  contractProposals,
  emptyProposal,
  PAYMENT_28,
  PAYMENT_30_60_90,
} from "./contract-fixtures";
import type { SampleContract } from "./contract-fixtures";

function proposed(sample: SampleContract) {
  return contractProposalSchema.parse(contractProposals[sample]).proposed;
}

const ipojucaValues = (): ContractFormValues =>
  formValuesFromProposal(proposed("ipojuca"));

function check(overrides: Partial<ContractFormValues>) {
  return checkContractForm({ ...ipojucaValues(), ...overrides });
}

const MESSAGES = {
  numberBlank: "Informe o número do contrato.",
  numberLong: "Use no máximo 40 caracteres.",
  customer: "Escolha o cliente do contrato.",
  dateFormat: "Informe a data no formato dd/mm/aaaa.",
  dateNonexistent: "Esta data não existe.",
  endBeforeStart: "O fim da vigência não pode ser anterior ao início.",
  noticeDays: "Informe o aviso prévio em dias, de 0 a 365.",
  paymentBlank: "Informe as condições de pagamento.",
  paymentLong: "Use no máximo 500 caracteres.",
  amountFormat: "Informe o valor no formato 35.000,00.",
  amountMaximum: "O valor máximo é R$ 21.474.836,47.",
};

describe("formValuesFromProposal", () => {
  it("fills the Ipojuca values", () => {
    expect(ipojucaValues()).toEqual({
      number: "CF-2025-019",
      customer: contractCustomers.ipojuca,
      startDate: "10/12/2025",
      endDate: "09/12/2026",
      noticeDays: "15",
      autoRenew: false,
      hasAmendment: false,
      paymentTerms: PAYMENT_28,
      minVolume: "35.000,00",
    });
  });

  it("fills the Palmares values with renewal checked", () => {
    expect(formValuesFromProposal(proposed("palmares"))).toEqual({
      number: "CF-2026-005",
      customer: contractCustomers.palmares,
      startDate: "01/03/2026",
      endDate: "28/02/2027",
      noticeDays: "60",
      autoRenew: true,
      hasAmendment: false,
      paymentTerms: PAYMENT_30_60_90,
      minVolume: "50.000,00",
    });
  });

  it("checks the amendment of Surubim", () => {
    expect(formValuesFromProposal(proposed("surubim")).hasAmendment).toBe(true);
  });

  it("leaves every null value empty and chooses no customer", () => {
    expect(
      formValuesFromProposal(
        contractProposalSchema.parse(emptyProposal).proposed,
      ),
    ).toEqual({
      number: "",
      customer: null,
      startDate: "",
      endDate: "",
      noticeDays: "",
      autoRenew: false,
      hasAmendment: false,
      paymentTerms: "",
      minVolume: "",
    });
  });

  it.each([
    {
      outcome: "needs_choice" as const,
      match: null,
      options: [contractCustomers.ipojuca, contractCustomers.sobral],
    },
    { outcome: "not_found" as const, match: null, options: [] },
  ])("chooses no customer for $outcome", (customer) => {
    expect(
      formValuesFromProposal({ ...proposed("ipojuca"), customer }).customer,
    ).toBeNull();
  });
});

describe("checkContractForm", () => {
  it("finds nothing wrong in the filled Ipojuca form", () => {
    expect(checkContractForm(ipojucaValues())).toEqual([]);
  });

  it.each([
    ["number", "", MESSAGES.numberBlank],
    ["number", "   ", MESSAGES.numberBlank],
    ["number", "a".repeat(41), MESSAGES.numberLong],
    ["startDate", "", MESSAGES.dateFormat],
    ["startDate", "2025-12-10", MESSAGES.dateFormat],
    ["startDate", "10/12/25", MESSAGES.dateFormat],
    ["startDate", "10-12-2025", MESSAGES.dateFormat],
    ["startDate", "31/11/2025", MESSAGES.dateNonexistent],
    ["endDate", "", MESSAGES.dateFormat],
    ["endDate", "30/02/2027", MESSAGES.dateNonexistent],
    ["endDate", "09/12/2025", MESSAGES.endBeforeStart],
    ["noticeDays", "", MESSAGES.noticeDays],
    ["noticeDays", "-1", MESSAGES.noticeDays],
    ["noticeDays", "1.5", MESSAGES.noticeDays],
    ["noticeDays", "1,5", MESSAGES.noticeDays],
    ["noticeDays", "366", MESSAGES.noticeDays],
    ["noticeDays", "quinze", MESSAGES.noticeDays],
    ["paymentTerms", "", MESSAGES.paymentBlank],
    ["paymentTerms", "  \n ", MESSAGES.paymentBlank],
    ["paymentTerms", "a".repeat(501), MESSAGES.paymentLong],
    ["minVolume", "", MESSAGES.amountFormat],
    ["minVolume", "35,000.00", MESSAGES.amountFormat],
    ["minVolume", "35.000,001", MESSAGES.amountFormat],
    ["minVolume", "21.474.836,48", MESSAGES.amountMaximum],
  ])("refuses %s %j with its message", (key, value, message) => {
    const field = key === "minVolume" ? "minVolumeCents" : key;

    expect(check({ [key]: value })).toEqual([{ field, message }]);
  });

  it("refuses a form without a customer", () => {
    expect(check({ customer: null })).toEqual([
      { field: "customer", message: MESSAGES.customer },
    ]);
  });

  it.each([
    ["number", ` ${"a".repeat(40)} `],
    ["startDate", "1/3/2025"],
    ["endDate", "10/12/2025"],
    ["noticeDays", "0"],
    ["noticeDays", "365"],
    ["noticeDays", " 15 "],
    ["paymentTerms", ` ${"a".repeat(500)} `],
    ["minVolume", "0"],
    ["minVolume", "21.474.836,47"],
  ])("accepts %s %j", (key, value) => {
    expect(check({ [key]: value })).toEqual([]);
  });

  it("refuses an end earlier than the start at the end", () => {
    expect(check({ startDate: "01/03/2026", endDate: "28/02/2026" })).toEqual([
      { field: "endDate", message: MESSAGES.endBeforeStart },
    ]);
  });

  it("does not compare the dates while the start is invalid", () => {
    expect(check({ startDate: "30/02/2026", endDate: "01/01/2020" })).toEqual([
      { field: "startDate", message: MESSAGES.dateNonexistent },
    ]);
  });

  it("lists a blank number and a negative notice, the number first", () => {
    expect(check({ number: "", noticeDays: "-1" })).toEqual([
      { field: "number", message: MESSAGES.numberBlank },
      { field: "noticeDays", message: MESSAGES.noticeDays },
    ]);
  });

  it("lists every invalid field in form order", () => {
    expect(
      check({
        minVolume: "x",
        paymentTerms: "",
        noticeDays: "x",
        endDate: "x",
        startDate: "x",
        customer: null,
        number: "",
      }).map(({ field }) => field),
    ).toEqual([
      "number",
      "customer",
      "startDate",
      "endDate",
      "noticeDays",
      "paymentTerms",
      "minVolumeCents",
    ]);
  });
});

describe("buildRegistrationBody", () => {
  const typed = (overrides: Partial<ContractFormValues> = {}) => ({
    ...ipojucaValues(),
    number: " CF-2025-019 ",
    startDate: "10/12/2025",
    endDate: "09/12/2026",
    noticeDays: "15",
    autoRenew: false,
    hasAmendment: false,
    paymentTerms: "Boleto em 28 dias",
    minVolume: "35.000,00",
    ...overrides,
  });

  it("builds exactly the documented body from the checked values", () => {
    expect(buildRegistrationBody(typed())).toEqual({
      number: "CF-2025-019",
      customerId: contractCustomers.ipojuca.id,
      startDate: "2025-12-10",
      endDate: "2026-12-09",
      noticeDays: 15,
      autoRenew: false,
      hasAmendment: false,
      paymentTerms: "Boleto em 28 dias",
      minVolumeCents: 3_500_000,
    });
  });

  it("builds a body the registration accepts", () => {
    expect(
      contractRegistrationBodySchema.safeParse(buildRegistrationBody(typed()))
        .success,
    ).toBe(true);
  });

  it("sends a one-digit day and month as YYYY-MM-DD", () => {
    expect(
      buildRegistrationBody(
        typed({ startDate: "1/3/2026", endDate: "28/2/2027" }),
      ),
    ).toMatchObject({
      startDate: "2026-03-01",
      endDate: "2027-02-28",
    });
  });

  it.each([
    ["35000", 3_500_000],
    ["35.000", 3_500_000],
    ["35.000,5", 3_500_050],
    ["35.000,00", 3_500_000],
  ])("sends the amount %j as %i cents", (minVolume, cents) => {
    expect(buildRegistrationBody(typed({ minVolume })).minVolumeCents).toBe(
      cents,
    );
  });

  it("trims the texts and sends the booleans and the chosen customer", () => {
    expect(
      buildRegistrationBody(
        typed({
          paymentTerms: "  Boleto em 28 dias \n",
          noticeDays: " 30 ",
          autoRenew: true,
          hasAmendment: true,
          customer: contractCustomers.sobral,
        }),
      ),
    ).toMatchObject({
      paymentTerms: "Boleto em 28 dias",
      noticeDays: 30,
      autoRenew: true,
      hasAmendment: true,
      customerId: contractCustomers.sobral.id,
    });
  });

  it("refuses to build a body from a form that does not pass the checks", () => {
    expect(() => buildRegistrationBody(typed({ number: "" }))).toThrow();
  });
});

describe("hasFormChanged", () => {
  it("finds no change in the values filled from the proposal", () => {
    expect(hasFormChanged(ipojucaValues(), ipojucaValues())).toBe(false);
  });

  it.each([
    ["number", "CF-2025-020"],
    ["number", "CF-2025-019 "],
    ["startDate", "11/12/2025"],
    ["endDate", "9/12/2026"],
    ["noticeDays", "16"],
    ["autoRenew", true],
    ["hasAmendment", true],
    ["paymentTerms", "Boleto em 28 dias"],
    ["minVolume", "35000"],
    ["customer", contractCustomers.sobral],
    ["customer", null],
  ])("finds a change in %s", (key, value) => {
    expect(
      hasFormChanged(ipojucaValues(), { ...ipojucaValues(), [key]: value }),
    ).toBe(true);
  });

  it("finds no change once a value is typed back", () => {
    const changed = { ...ipojucaValues(), number: "CF-2025-020" };

    expect(
      hasFormChanged(ipojucaValues(), { ...changed, number: "CF-2025-019" }),
    ).toBe(false);
  });

  it("compares the chosen customer by id", () => {
    expect(
      hasFormChanged(ipojucaValues(), {
        ...ipojucaValues(),
        customer: { ...contractCustomers.ipojuca },
      }),
    ).toBe(false);
  });

  it("finds a change when a customer is chosen where none was", () => {
    const empty = formValuesFromProposal(
      contractProposalSchema.parse(emptyProposal).proposed,
    );

    expect(
      hasFormChanged(empty, { ...empty, customer: contractCustomers.ipojuca }),
    ).toBe(true);
  });
});
