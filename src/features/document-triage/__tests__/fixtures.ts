// Synthetic data shaped as the triage `200` response in the backend openapi.json.
export function customer(index: number) {
  return {
    id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    erpId: `C-${String(index).padStart(3, "0")}`,
    name: `Example Customer ${index}`,
    cnpj: "12345678000195",
  };
}

export const triageResult = {
  classification: "order",
  reason: "The document lists items and quantities to buy.",
  customer: { outcome: "confirmed", match: customer(1), options: [] },
  notes: ["Delivery date is missing."],
  steps: [
    { kind: "read", description: "Read the document." },
    { kind: "query", description: "Searched the customer by CNPJ." },
    { kind: "conclusion", description: "Classified as an order." },
  ],
  contractProposal: null,
  orderProposal: null,
};
