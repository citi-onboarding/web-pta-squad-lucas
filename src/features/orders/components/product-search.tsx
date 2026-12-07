import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import { SectionHeader } from "@/shared/components/section-header";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { formatCents } from "../lib/format";
import { parseQuantity, quantityRule } from "../lib/quantity";
import { useReportSessionRefusal } from "../lib/use-report-session-refusal";
import { productsQueryOptions } from "../queries/order-queries";
import type { CatalogProduct } from "../types/order";
import { Notice } from "./notice";
import { PlusIcon } from "./plus-icon";
import { fieldInput, navyButton, outlineButton, panel } from "./styles";

// Suggestions appear while typing, after a short pause and from two characters;
// Enter or "Buscar" searches at once, whatever the length.
const SUGGEST_MIN_LENGTH = 2;
const SUGGEST_DELAY_MS = 200;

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
    <li className="border-border-default hover:bg-surface-hover animate-results-in border-b px-4 py-3 transition-colors last:border-b-0 motion-reduce:animate-none motion-reduce:transition-none">
      <form
        className="flex flex-wrap items-center gap-x-4 gap-y-2"
        noValidate
        onSubmit={add}
      >
        <div className="min-w-48 flex-[1_1_14rem]">
          <p className="text-sm font-medium break-words">
            {product.description}
          </p>
          <p className="text-text-secondary text-xs">
            <span className="font-mono tabular-nums">{product.erpId}</span> ·{" "}
            {product.unit}
          </p>
        </div>
        <p className="text-sm font-semibold whitespace-nowrap tabular-nums">
          {formatCents(product.listPriceCents)}
        </p>
        <input
          aria-invalid={invalid}
          aria-label={`Quantidade a incluir de ${product.description}`}
          className={`${fieldInput} w-20 text-right tabular-nums`}
          inputMode="numeric"
          min={1}
          onChange={(event) => setTyped(event.target.value)}
          step={1}
          type="number"
          value={typed}
        />
        <button
          aria-label={`Adicionar ${product.description}`}
          className={outlineButton}
          type="submit"
        >
          <PlusIcon />
          Adicionar
        </button>
      </form>
      {invalid ? (
        <p className="text-danger mt-2 text-xs" role="alert">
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
  // The previous suggestions stay while the next ones load, so the list does not
  // blink on each keystroke.
  const products = useQuery({
    ...productsQueryOptions(client, query),
    placeholderData: keepPreviousData,
  });
  const showData = query !== "" ? products.data : undefined;

  useReportSessionRefusal(products.error, onSessionRefused);

  useEffect(() => {
    const typed = text.trim();
    const next = typed.length >= SUGGEST_MIN_LENGTH ? typed : "";

    // A short text keeps the last suggestions; only an empty field clears them.
    if (typed.length > 0 && next === "") {
      return;
    }

    const timer = setTimeout(() => setQuery(next), SUGGEST_DELAY_MS);

    return () => clearTimeout(timer);
  }, [text]);

  function search(event: FormEvent) {
    event.preventDefault();
    setQuery(text.trim());
  }

  return (
    <section aria-labelledby="product-search-title" className={panel}>
      <SectionHeader
        icon="package"
        title="Incluir produtos"
        titleId="product-search-title"
      />
      <form
        className="border-border-default flex gap-2 border-b px-4 py-3"
        onSubmit={search}
        role="search"
      >
        <div className="relative min-w-0 flex-1">
          <svg
            aria-hidden="true"
            className="text-text-muted pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            aria-label="Buscar produto por código ou descrição"
            className={`${fieldInput} h-10 w-full pl-9`}
            onChange={(event) => setText(event.target.value)}
            placeholder="Buscar por código ou descrição"
            type="search"
            value={text}
          />
        </div>
        <button className={navyButton} type="submit">
          Buscar
        </button>
      </form>

      {query === "" ? (
        <p className="text-text-muted px-4 py-6 text-center text-sm">
          Digite o código ou a descrição para ver sugestões de produtos ativos
          do ERP.
        </p>
      ) : null}

      {products.isFetching && !showData && query !== "" ? (
        <>
          <p className="sr-only" role="status">
            Buscando produtos…
          </p>
          <div
            aria-hidden="true"
            className="animate-pulse motion-reduce:animate-none"
          >
            {[0, 1, 2].map((row) => (
              <div
                className="border-border-default flex h-[61px] items-center justify-between border-b px-4 last:border-b-0"
                key={row}
              >
                <div>
                  <div className="bg-surface-track h-4 w-52 rounded" />
                  <div className="bg-surface-track mt-2 h-3 w-20 rounded" />
                </div>
                <div className="bg-surface-track h-4 w-16 rounded" />
                <div className="bg-surface-track h-9 w-24 rounded" />
              </div>
            ))}
          </div>
        </>
      ) : null}
      {products.isFetching && showData ? (
        <p className="sr-only" role="status">
          Buscando produtos…
        </p>
      ) : null}

      {products.isError ? (
        <div className="p-4">
          <Notice tone="error" title="Não foi possível buscar os produtos.">
            <p>{getFailureReason(products.error)}</p>
            <button
              className={`${outlineButton} mt-2`}
              onClick={() => void products.refetch()}
              type="button"
            >
              Tentar novamente
            </button>
          </Notice>
        </div>
      ) : null}

      {showData?.products.length === 0 && !products.isPlaceholderData ? (
        <p className="text-text-muted px-4 py-6 text-center text-sm">
          Nenhum produto ativo encontrado.
        </p>
      ) : null}

      {showData && showData.products.length > 0 ? (
        <ul
          aria-busy={products.isFetching}
          aria-label="Resultados da busca"
          className={`max-h-80 overflow-y-auto transition-opacity duration-150 motion-reduce:transition-none ${products.isFetching ? "opacity-70" : ""}`}
        >
          {showData.products.map((product) => (
            <SearchResult key={product.id} onAdd={onAdd} product={product} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
