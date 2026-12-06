import type { ContractProposal } from "../types/contract-proposal";
import { triageResult } from "./fixtures";

// Synthetic data shaped as `contractProposal` of the triage `200` response and
// as the `201` of POST /api/v1/contracts in the backend openapi.json. The texts
// are those of the six sample PDFs; the proposed values follow the answer key
// of the backend change `s3-04-triage-contract-proposal`.

export const PAYMENT_28 =
  "boleto bancário em 28 dias, contados da emissão da nota fiscal";
export const PAYMENT_30_60 =
  "boleto bancário em 30 e 60 dias, contados da emissão da nota fiscal";
export const PAYMENT_30_60_90 =
  "boleto bancário em 30, 60 e 90 dias, contados da emissão da nota fiscal";
export const RENEWAL_BY_AMENDMENT =
  "A renovação deste contrato dependerá de termo aditivo, devendo a parte interessada manifestar-se por escrito";
export const AUTOMATIC_RENEWAL =
  "O presente contrato será renovado automaticamente por igual período, salvo manifestação em contrário";
export const IPOJUCA_TERM =
  "12 (doze) meses, contados da data de sua assinatura";

export const contractCustomers = {
  ipojuca: {
    id: "00000000-0000-4000-8000-000000000093",
    erpId: "C0093",
    name: "Construções Ipojuca S.A.",
    cnpj: "39098671000172",
  },
  beloJardim: {
    id: "00000000-0000-4000-8000-000000000091",
    erpId: "C0091",
    name: "Materiais Belo Jardim S.A.",
    cnpj: "61636375000137",
  },
  maracatu: {
    id: "00000000-0000-4000-8000-000000000032",
    erpId: "C0032",
    name: "Construtora Maracatu Ltda",
    cnpj: "85320070000180",
  },
  surubim: {
    id: "00000000-0000-4000-8000-000000000014",
    erpId: "C0014",
    name: "Comercial Surubim Ltda",
    cnpj: "45764479000170",
  },
  sobral: {
    id: "00000000-0000-4000-8000-000000000010",
    erpId: "C0010",
    name: "Construções Sobral S.A.",
    cnpj: "83571250000109",
  },
  palmares: {
    id: "00000000-0000-4000-8000-000000000107",
    erpId: "C0107",
    name: "Serviços Elétricos Palmares Ltda",
    cnpj: "10533783000122",
  },
};

type AsWritten = ContractProposal["asWritten"];

// Defaults are the Belo Jardim reading, as in the backend tests.
function asWritten(overrides: Partial<AsWritten> = {}): AsWritten {
  return {
    number: "CF-2025-011",
    customerName: "MATERIAIS BELO JARDIM S.A.",
    customerCnpj: "61.636.375/0001-37",
    signingDate: "Recife, 28 de outubro de 2025.",
    start: "1º de novembro de 2025",
    end: "31 de outubro de 2026",
    term: null,
    noticePeriod: "30 (trinta) dias",
    paymentTerms: PAYMENT_30_60,
    minMonthlyVolume: "R$ 70.000,00 (setenta mil reais)",
    renewal: RENEWAL_BY_AMENDMENT,
    statesAutomaticRenewal: false,
    amendments: [],
    ...overrides,
  };
}

function confirmed(customer: (typeof contractCustomers)["ipojuca"]) {
  return { outcome: "confirmed" as const, match: customer, options: [] };
}

export const contractProposals = {
  ipojuca: {
    asWritten: asWritten({
      number: "CF-2025-019",
      customerName: "CONSTRUÇÕES IPOJUCA S.A.",
      customerCnpj: "39.098.671/0001-72",
      signingDate: "Recife, 10 de dezembro de 2025.",
      start: null,
      end: null,
      term: IPOJUCA_TERM,
      noticePeriod: "15 (quinze) dias",
      paymentTerms: PAYMENT_28,
      minMonthlyVolume: "R$ 35.000,00 (trinta e cinco mil reais)",
    }),
    proposed: {
      number: "CF-2025-019",
      customer: confirmed(contractCustomers.ipojuca),
      startDate: "2025-12-10",
      endDate: "2026-12-09",
      noticeDays: 15,
      noticeDeadline: "2026-11-24",
      autoRenew: false,
      hasAmendment: false,
      paymentTerms: PAYMENT_28,
      minVolumeCents: 3_500_000,
    },
    warnings: [
      { code: "start_date_from_signing", field: "startDate" },
      { code: "end_date_from_term", field: "endDate" },
    ],
  },
  beloJardim: {
    asWritten: asWritten(),
    proposed: {
      number: "CF-2025-011",
      customer: confirmed(contractCustomers.beloJardim),
      startDate: "2025-11-01",
      endDate: "2026-10-31",
      noticeDays: 30,
      noticeDeadline: "2026-10-01",
      autoRenew: false,
      hasAmendment: false,
      paymentTerms: PAYMENT_30_60,
      minVolumeCents: 7_000_000,
    },
    warnings: [],
  },
  maracatu: {
    asWritten: asWritten({
      number: "CF-2025-014",
      customerName: "CONSTRUTORA MARACATU LTDA",
      customerCnpj: "85.320.070/0001-80",
      signingDate: "Recife, 24 de novembro de 2025.",
      start: "1º de dezembro de 2025",
      end: "30 de novembro de 2026",
      paymentTerms: PAYMENT_30_60_90,
      minMonthlyVolume: "R$ 40.000,00 (quarenta mil reais)",
    }),
    proposed: {
      number: "CF-2025-014",
      customer: confirmed(contractCustomers.maracatu),
      startDate: "2025-12-01",
      endDate: "2026-11-30",
      noticeDays: 30,
      noticeDeadline: "2026-10-31",
      autoRenew: false,
      hasAmendment: false,
      paymentTerms: PAYMENT_30_60_90,
      minVolumeCents: 4_000_000,
    },
    warnings: [],
  },
  surubim: {
    asWritten: asWritten({
      number: "CF-2025-016",
      customerName: "COMERCIAL SURUBIM LTDA",
      customerCnpj: "45.764.479/0001-70",
      signingDate: "Recife, 10 de novembro de 2025.",
      start: "16 de novembro de 2025",
      end: "15 de novembro de 2026",
      minMonthlyVolume: "R$ 45.000,00 (quarenta e cinco mil reais)",
      amendments: [
        {
          signingDate: "3 de novembro de 2026",
          end: "15 de maio de 2027",
          minMonthlyVolume: "R$ 55.000,00 (cinquenta e cinco mil reais)",
        },
      ],
    }),
    proposed: {
      number: "CF-2025-016",
      customer: confirmed(contractCustomers.surubim),
      startDate: "2025-11-16",
      endDate: "2027-05-15",
      noticeDays: 30,
      noticeDeadline: "2027-04-15",
      autoRenew: false,
      hasAmendment: true,
      paymentTerms: PAYMENT_30_60,
      minVolumeCents: 5_500_000,
    },
    warnings: [
      { code: "amendment_applied", field: "endDate" },
      { code: "amendment_applied", field: "minVolumeCents" },
    ],
  },
  sobral: {
    asWritten: asWritten({
      number: "CF-2026-002",
      customerName: "CONSTRUÇÕES SOBRAL S.A.",
      customerCnpj: "83.571.250/0001-09",
      signingDate: "Recife, 12 de janeiro de 2026.",
      start: "quinze de janeiro de dois mil e vinte e seis",
      end: "quatorze de janeiro de dois mil e vinte e sete",
      minMonthlyVolume: "R$ 60.000,00 (sessenta mil reais)",
    }),
    proposed: {
      number: "CF-2026-002",
      customer: confirmed(contractCustomers.sobral),
      startDate: "2026-01-15",
      endDate: "2027-01-14",
      noticeDays: 30,
      noticeDeadline: "2026-12-15",
      autoRenew: false,
      hasAmendment: false,
      paymentTerms: PAYMENT_30_60,
      minVolumeCents: 6_000_000,
    },
    warnings: [],
  },
  palmares: {
    asWritten: asWritten({
      number: "CF-2026-005",
      customerName: "SERVIÇOS ELÉTRICOS PALMARES LTDA",
      customerCnpj: "10.533.783/0001-22",
      signingDate: "Recife, 20 de fevereiro de 2026.",
      start: "1º de março de 2026",
      end: "28 de fevereiro de 2027",
      noticePeriod: "60 (sessenta) dias",
      paymentTerms: PAYMENT_30_60_90,
      minMonthlyVolume: "R$ 50.000,00 (cinquenta mil reais)",
      renewal: AUTOMATIC_RENEWAL,
      statesAutomaticRenewal: true,
    }),
    proposed: {
      number: "CF-2026-005",
      customer: confirmed(contractCustomers.palmares),
      startDate: "2026-03-01",
      endDate: "2027-02-28",
      noticeDays: 60,
      noticeDeadline: "2026-12-30",
      autoRenew: true,
      hasAmendment: false,
      paymentTerms: PAYMENT_30_60_90,
      minVolumeCents: 5_000_000,
    },
    warnings: [],
  },
} satisfies Record<string, ContractProposal>;

export type SampleContract = keyof typeof contractProposals;

// A proposal whose every nullable value is null, with no customer found.
export const emptyProposal = {
  asWritten: asWritten({
    number: null,
    customerName: null,
    customerCnpj: null,
    signingDate: null,
    start: null,
    end: null,
    term: null,
    noticePeriod: null,
    paymentTerms: null,
    minMonthlyVolume: null,
    renewal: null,
  }),
  proposed: {
    number: null,
    customer: { outcome: "not_found", match: null, options: [] },
    startDate: null,
    endDate: null,
    noticeDays: null,
    noticeDeadline: null,
    autoRenew: false,
    hasAmendment: false,
    paymentTerms: null,
    minVolumeCents: null,
  },
  warnings: [
    { code: "missing", field: "number" },
    { code: "missing", field: "customer" },
    { code: "missing", field: "startDate" },
    { code: "missing", field: "endDate" },
    { code: "missing", field: "noticeDays" },
    { code: "missing", field: "paymentTerms" },
    { code: "missing", field: "minVolumeCents" },
  ],
} satisfies ContractProposal;

// A triage answer that classifies the document as a contract.
export function contractResult(
  proposal: ContractProposal = contractProposals.ipojuca,
) {
  return {
    ...triageResult,
    classification: "contract",
    contractProposal: proposal,
  };
}

// The `201` of the Ipojuca registration, as a contract list entry.
export const registeredIpojuca = {
  id: "00000000-0000-4000-8000-00000000c019",
  number: "CF-2025-019",
  customer: { code: "C0093", name: "Construções Ipojuca S.A." },
  endDate: "2026-12-09",
  noticeDays: 15,
  noticeDeadline: "2026-11-24",
  autoRenew: false,
  hasAmendment: false,
  status: { kind: "NOTIFY_BY" },
  daysUntilDeadline: 2,
};

// A customer as GET /api/v1/customers?q= answers it.
export function searchedCustomer(index: number) {
  return {
    id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    erpId: `C${String(index).padStart(4, "0")}`,
    name: `Searched Customer ${index}`,
    cnpj: "12345678000195",
    city: "Recife",
    state: "PE",
    segment: "Construção",
    status: "ACTIVE",
    seller: null,
  };
}
