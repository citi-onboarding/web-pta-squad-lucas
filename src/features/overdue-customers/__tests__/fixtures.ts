export const overdueCustomersFixture = {
  sellers: [
    { id: "seller-marcos", name: "Marcos Viana" },
    { id: "seller-patricia", name: "Patrícia Lins" },
    { id: "seller-rodrigo", name: "Rodrigo Albuquerque" },
  ],
  items: [
    {
      customer: {
        id: "cust-sobral",
        code: "C0071",
        name: "Comercial Sobral S.A.",
      },
      seller: {
        id: "seller-rodrigo",
        name: "Rodrigo Albuquerque",
      },
      overdueCents: 1_439_982,
      maxDaysLate: 30,
      receivables: [
        {
          erpId: 901442,
          installment: "2/3",
          dueDate: "2026-10-20",
          daysLate: 30,
          amountCents: 1_107_022,
        },
        {
          erpId: 901566,
          installment: "2/3",
          dueDate: "2026-11-01",
          daysLate: 18,
          amountCents: 332_960,
        },
      ],
    },
    {
      customer: {
        id: "cust-arcoverde",
        code: "C0031",
        name: "Elétrica Arcoverde ME",
      },
      seller: {
        id: "seller-patricia",
        name: "Patrícia Lins",
      },
      overdueCents: 359_059,
      maxDaysLate: 29,
      receivables: [
        {
          erpId: 901500,
          installment: "1/2",
          dueDate: "2026-10-21",
          daysLate: 29,
          amountCents: 359_059,
        },
      ],
    },
    {
      customer: {
        id: "cust-surubim",
        code: "C0072",
        name: "Instaladora Surubim S.A.",
      },
      seller: {
        id: "seller-marcos",
        name: "Marcos Viana",
      },
      overdueCents: 1_576_089,
      maxDaysLate: 28,
      receivables: [
        {
          erpId: 901520,
          installment: "1/1",
          dueDate: "2026-10-22",
          daysLate: 28,
          amountCents: 1_576_089,
        },
      ],
    },
  ],
};
