import type { AsWritten, WarningCode } from "../types/contract-proposal";

export const warningTexts: Record<WarningCode, string> = {
  missing: "O documento não informa este valor.",
  not_converted:
    "Não foi possível converter o texto do documento. Confira e preencha este valor.",
  end_date_from_term: "Fim calculado pelo prazo em meses. Confira.",
  start_date_from_signing:
    "Início igual à data de assinatura, porque o documento não informa outro. Confira.",
  amendment_applied: "Valor do termo aditivo mais recente. Confira.",
  amendment_order_uncertain:
    "Não foi possível saber qual termo aditivo é o mais recente; foi usado o último do documento. Confira.",
  end_before_start: "O fim da vigência é anterior ao início.",
};

export const proposalFieldLabels = {
  number: "Número do contrato",
  customer: "Cliente",
  startDate: "Início da vigência",
  endDate: "Fim da vigência",
  noticeDays: "Aviso prévio (dias)",
  noticeDeadline: "Data limite de aviso",
  autoRenew: "Renovação automática",
  hasAmendment: "Contrato com termo aditivo",
  paymentTerms: "Condições de pagamento",
  minVolumeCents: "Volume mínimo mensal",
} as const;

export type ProposalField = keyof typeof proposalFieldLabels;

export const customerOutcomeTexts = {
  confirmed: "Confirmado pelo CNPJ do contratante.",
  needs_choice: "Escolha o cliente entre as opções ou busque outro.",
  not_found: "Nenhum cliente encontrado para o contratante.",
} as const;

// How a document text that is missing reads.
export const notStated = "não informado";

type DocumentText = Exclude<
  keyof AsWritten,
  "statesAutomaticRenewal" | "amendments"
>;

// The document texts behind each value, in the order they are shown. The
// amendments are listed apart, under "Termos aditivos no documento".
const documentTextSources: Record<
  ProposalField,
  [label: string, source: DocumentText][]
> = {
  number: [["No documento:", "number"]],
  customer: [
    ["Contratante no documento:", "customerName"],
    ["CNPJ:", "customerCnpj"],
  ],
  startDate: [
    ["No documento:", "start"],
    ["Assinatura no documento:", "signingDate"],
  ],
  endDate: [
    ["No documento:", "end"],
    ["Prazo no documento:", "term"],
  ],
  noticeDays: [["No documento:", "noticePeriod"]],
  noticeDeadline: [],
  autoRenew: [["Cláusula de renovação no documento:", "renewal"]],
  hasAmendment: [],
  paymentTerms: [["No documento:", "paymentTerms"]],
  minVolumeCents: [["No documento:", "minMonthlyVolume"]],
};

export function documentTexts(field: ProposalField, asWritten: AsWritten) {
  return documentTextSources[field].map(([label, source]) => ({
    label,
    text: asWritten[source] ?? notStated,
  }));
}
