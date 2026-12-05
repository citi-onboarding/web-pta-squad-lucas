import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import {
  customerSearchQueryOptions,
  MIN_SEARCH_LENGTH,
} from "../queries/customer-search-query";
import type { CustomerReader } from "../types/customer";
import { CustomerResults } from "./customer-results";

const MAX_SEARCH_LENGTH = 100;
const RESULT_LIMIT = 20;
const DEBOUNCE_MS = 300;

// Marks the address changes made by typing, so they do not overwrite the field.
const typedState = { typed: true };

type CustomerSearchPageProps = {
  client: ApiClient;
  reader: CustomerReader;
  onSessionRefused: () => void;
};

function countMessage(count: number) {
  if (count === 0) {
    return "Nenhum cliente encontrado.";
  }

  return count === 1 ? "1 cliente encontrado" : `${count} clientes encontrados`;
}

export function CustomerSearchPage({
  client,
  reader,
  onSessionRefused,
}: CustomerSearchPageProps) {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const addressText = (searchParams.get("q") ?? "").slice(0, MAX_SEARCH_LENGTH);
  const searched = addressText.trim();

  const [typed, setTyped] = useState(addressText);
  const [seenKey, setSeenKey] = useState(location.key);

  // A change of address that typing did not make, such as the menu entry,
  // replaces what is in the field.
  if (location.key !== seenKey) {
    setSeenKey(location.key);

    if (!(location.state as typeof typedState | null)?.typed) {
      setTyped(addressText);
    }
  }

  function writeAddress() {
    const text = typed.trim();

    if (text !== searched) {
      setSearchParams(text ? { q: text } : {}, {
        replace: true,
        state: typedState,
      });
    }
  }

  useEffect(() => {
    const timer = setTimeout(writeAddress, DEBOUNCE_MS);

    return () => clearTimeout(timer);
    // Only a new text or address restarts the pause.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed, searched]);

  const search = useQuery(customerSearchQueryOptions(client, reader, searched));
  const status =
    search.error instanceof ApiError ? search.error.status : undefined;

  useEffect(() => {
    if (status === 401 || status === 403) {
      onSessionRefused();
    }
    // Reported once per failure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.error]);

  function submit(event: FormEvent) {
    event.preventDefault();
    writeAddress();
  }

  const isShort = searched.length < MIN_SEARCH_LENGTH;
  const isPending = !isShort && search.isFetching && !search.data;
  const failure = !isShort && !isPending ? search.error : null;
  const customers =
    !isShort && !search.isError ? search.data?.customers : undefined;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-semibold">Clientes</h1>

      <form className="mt-4" onSubmit={submit} role="search">
        <label className="block text-sm font-medium" htmlFor="customer-search">
          Buscar cliente por nome, código ou CNPJ
        </label>
        <input
          autoComplete="off"
          className="mt-1 w-full rounded border border-zinc-500 bg-white px-3 py-2"
          id="customer-search"
          maxLength={MAX_SEARCH_LENGTH}
          onChange={(event) => setTyped(event.target.value)}
          type="search"
          value={typed}
        />
      </form>

      {isShort ? (
        <p className="mt-3 text-sm">Digite pelo menos 2 caracteres.</p>
      ) : null}

      {isPending ? (
        <p className="mt-3" role="status">
          Buscando clientes…
        </p>
      ) : null}

      {failure && status === 403 ? (
        <p className="mt-3" role="alert">
          Você não tem acesso a esta página
        </p>
      ) : failure ? (
        <div className="mt-3 text-red-800" role="alert">
          <p>Não foi possível buscar os clientes.</p>
          {status === 400 ? (
            <p>Altere o texto e tente novamente.</p>
          ) : (
            <>
              <p>{getFailureReason(failure)}</p>
              <button
                className="mt-2 rounded border border-current px-3 py-1 font-medium"
                onClick={() => void search.refetch()}
                type="button"
              >
                Tentar novamente
              </button>
            </>
          )}
        </div>
      ) : null}

      {customers ? (
        <>
          <div className="mt-3" role="status">
            <p>{countMessage(customers.length)}</p>
            {customers.length === 0 ? (
              <p className="text-sm">Digite os acentos como no cadastro.</p>
            ) : null}
            {customers.length === RESULT_LIMIT ? (
              <p className="text-sm">
                Mostrando 20 clientes. Refine a busca para ver outros.
              </p>
            ) : null}
          </div>
          {customers.length > 0 ? (
            <CustomerResults
              customers={customers}
              showSeller={reader.role !== "SELLER"}
            />
          ) : null}
        </>
      ) : null}
    </main>
  );
}
