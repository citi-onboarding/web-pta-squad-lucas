import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { formatCents } from "../lib/format";
import { parseQuantity, quantityRule } from "../lib/quantity";
import { useReportSessionRefusal } from "../lib/use-report-session-refusal";
import { productsQueryOptions } from "../queries/order-queries";
import type { CatalogProduct } from "../types/order";
import { button, card, failure, input, muted } from "./styles";

function SearchResult({
  product,
  onAdd,
}: {
  product: CatalogProduct;
  onAdd: (product: CatalogProduct, quantity: number) => void;
}) {
  const [typed, setTyped] = useState("1");
  const [invalid, setInvalid] = useState(false);

  function add(event: FormEvent) {
    event.preventDefault();
    const quantity = parseQuantity(typed);
    setInvalid(quantity === null);

    if (quantity !== null) {
      onAdd(product, quantity);
    }
  }

  return (
    <li className={card}>
      <p className="font-medium break-words">{product.description}</p>
      <p className={muted}>
        {product.erpId} · {product.unit} · {formatCents(product.listPriceCents)}
      </p>
      <form
        className="mt-2 flex flex-wrap items-center gap-3"
        noValidate
        onSubmit={add}
      >
        <label className="flex items-center gap-2 text-sm">
          Quantidade
          <input
            aria-invalid={invalid}
            aria-label={`Quantidade a incluir de ${product.description}`}
            className={`${input} w-24`}
            inputMode="numeric"
            min={1}
            onChange={(event) => setTyped(event.target.value)}
            step={1}
            type="number"
            value={typed}
          />
        </label>
        <button
          aria-label={`Adicionar ${product.description}`}
          className={`${button} text-sm`}
          type="submit"
        >
          Adicionar
        </button>
      </form>
      {invalid ? (
        <p className={`mt-2 text-sm ${failure}`} role="alert">
          {quantityRule}
        </p>
      ) : null}
    </li>
  );
}

type ProductSearchProps = {
  client: ApiClient;
  onAdd: (product: CatalogProduct, quantity: number) => void;
  onSessionRefused: () => void;
};

export function ProductSearch({
  client,
  onAdd,
  onSessionRefused,
}: ProductSearchProps) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const products = useQuery(productsQueryOptions(client, query));

  useReportSessionRefusal(products.error, onSessionRefused);

  function search(event: FormEvent) {
    event.preventDefault();
    setQuery(text.trim());
  }

  return (
    <section aria-labelledby="product-search-title" className="mt-6">
      <h2 className="text-lg font-semibold" id="product-search-title">
        Incluir produtos
      </h2>
      <form
        className="mt-2 flex flex-wrap gap-2"
        onSubmit={search}
        role="search"
      >
        <input
          aria-label="Buscar produto por código ou descrição"
          className={`${input} min-w-0 flex-1`}
          onChange={(event) => setText(event.target.value)}
          type="search"
          value={text}
        />
        <button className={button} type="submit">
          Buscar
        </button>
      </form>

      {products.isFetching ? (
        <p className="mt-3" role="status">
          Buscando produtos…
        </p>
      ) : null}

      {products.isError ? (
        <div className={`mt-3 ${failure}`} role="alert">
          <p>Não foi possível buscar os produtos.</p>
          <p>{getFailureReason(products.error)}</p>
          <button
            className={`${button} mt-2`}
            onClick={() => void products.refetch()}
            type="button"
          >
            Tentar novamente
          </button>
        </div>
      ) : null}

      {products.data?.products.length === 0 ? (
        <p className="mt-3">Nenhum produto ativo encontrado.</p>
      ) : null}

      {products.data && products.data.products.length > 0 ? (
        <ul aria-label="Resultados da busca" className="mt-3 space-y-3">
          {products.data.products.map((product) => (
            <SearchResult key={product.id} onAdd={onAdd} product={product} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
