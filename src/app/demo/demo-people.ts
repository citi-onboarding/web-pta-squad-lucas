// Fictitious people, named as in the backend seed. No password exists here.
export const demoPeople = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    name: "Patrícia Lins",
    email: "patricia@distrilux.com.br",
    role: "SELLER",
    title: "Vendedora",
    erpSellerName: "Patrícia Lins",
  },
  {
    id: "10000000-0000-4000-8000-000000000006",
    name: "Fernanda Cavalcanti",
    email: "fernanda@distrilux.com.br",
    role: "MANAGER",
    title: "Gerente",
    erpSellerName: null,
  },
  {
    id: "10000000-0000-4000-8000-000000000007",
    name: "Sérgio Barros",
    email: "sergio@distrilux.com.br",
    role: "FINANCE",
    title: "Financeiro",
    erpSellerName: null,
  },
  {
    id: "10000000-0000-4000-8000-000000000008",
    name: "Lucas Moura",
    email: "lucas@distrilux.com.br",
    role: "ADMIN",
    title: "Administrador",
    erpSellerName: null,
  },
] as const;
