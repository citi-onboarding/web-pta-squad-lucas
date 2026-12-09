export const calculationTime = "2026-11-23T06:00:00.000Z";

export const sellers = [
  { id: "seller-patricia", name: "Patrícia Lins" },
  { id: "seller-juliana", name: "Juliana Freitas" },
] as const;

export const savedContact = {
  contactedAt: "2026-11-26T14:00:00.000Z",
  recordedBy: { id: "manager", name: "Fernanda Cavalcanti" },
};

export const riskItems = [
  {
    customerId: "00000000-0000-4000-8000-000000000001",
    customerCode: "C0016",
    customerName: "Instaladora Garanhuns Ltda",
    segment: "Instaladoras",
    seller: sellers[0],
    band: "HIGH",
    probability: 0.82,
    mainReason: "Comprou 62% menos nos últimos 3 meses.",
    calculatedAt: calculationTime,
    lastPurchaseDate: "2026-09-02",
    revenue12mCents: 4_820_000,
    contact: null,
  },
  {
    customerId: "00000000-0000-4000-8000-000000000002",
    customerCode: "C0015",
    customerName: "Materiais Seridó EIRELI",
    segment: "Revendas",
    seller: sellers[1],
    band: "MEDIUM",
    probability: 0.44,
    mainReason: "Está há 81 dias sem comprar.",
    calculatedAt: calculationTime,
    lastPurchaseDate: "2026-08-30",
    revenue12mCents: 21_240_000,
    contact: null,
  },
] as const;

export const riskList = {
  calculatedAt: calculationTime,
  sellers,
  segments: ["Instaladoras", "Revendas"],
  items: riskItems,
};
