const people =
  "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 6.5m2 3.5a6 6 0 0 1 3 5.5";
const document = "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6";

const paths: Record<string, string> = {
  "/clientes": people,
  "/clientes-em-risco": "M12 4 2.5 20h19zM12 10v4.5M12 17.5v.01",
  "/triagem": "M4 13h5l1.5 3h3L15 13h5M4 13l3-8h10l3 8v7H4z",
  "/pedidos": document,
  "/painel": "M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z",
  "/contratos": "M6 3h12v18l-6-3.5L6 21zM9 8h6M9 11.500h6",
  "/financeiro/fila":
    "M3 6h18v12H3zM12 14.5a2.5 2.5 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM6.500 12h.01M17.500 12h.01",
  "/usuarios": people,
  "/carga": "M12 15V4m-4 4 4-4 4 4M4 15v5h16v-5",
  "/sincronizacao":
    "M4 11a8 8 0 0 1 14-4.500L20 9M20 4v5h-5M20 13a8 8 0 0 1-14 4.500L4 15M4 20v-5h5",
  "/execucoes-do-agente":
    "M12 8V4H8M6 8h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2ZM2 14h2M20 14h2M15 13v2M9 13v2",
};

export function NavIcon({ path }: { path: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d={paths[path] ?? document} />
    </svg>
  );
}
