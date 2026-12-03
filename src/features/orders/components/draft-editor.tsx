import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import { getBlockedReason, getSaveRefusal, isTransient } from "../lib/failures";
import { formatCents, shortId } from "../lib/format";
import { useReportSessionRefusal } from "../lib/use-report-session-refusal";
import { draftQueryOptions } from "../queries/order-queries";
import { useAutosave } from "../queries/use-autosave";
import { MAX_DRAFT_LINES, MAX_QUANTITY } from "../types/order";
import type {
  CatalogProduct,
  Draft,
  DraftActor,
  DraftLine,
} from "../types/order";
import { DraftLineItem } from "./draft-line-item";
import { ProductSearch } from "./product-search";
import { button, failure, muted, title } from "./styles";

type DraftEditorProps = {
  actor: DraftActor;
  client: ApiClient;
  draftId: string;
  onSessionRefused: () => void;
};

function Unavailable({ reason }: { reason: string }) {
  return (
    <div>
      <h1 className={title}>Rascunho de pedido</h1>
      <p className={`mt-4 ${failure}`} role="alert">
        {reason}
      </p>
      <Link className="mt-4 inline-block underline" to="/clientes">
        Voltar aos clientes
      </Link>
    </div>
  );
}

function toLines(draft: Draft): DraftLine[] {
  return draft.items.map(({ productId, product, ...item }) => ({
    productId,
    quantity: item.quantity,
    erpId: product.erpId,
    description: product.description,
    unit: product.unit,
    unitPriceCents: item.unitPriceCents,
    active: product.active,
  }));
}

function EditableDraft({
  actor,
  client,
  draft,
  onSessionRefused,
}: {
  actor: DraftActor;
  client: ApiClient;
  draft: Draft;
  onSessionRefused: () => void;
}) {
  const { pending, error, save, retry } = useAutosave(client, actor, draft.id);
  const [refusal, setRefusal] = useState<string | null>(null);
  const lines = pending ?? toLines(draft);
  const blockedReason = error ? getBlockedReason(error) : null;
  const exceeded = draft.totalCents > draft.availableCreditCents;

  useReportSessionRefusal(error, onSessionRefused);

  if (blockedReason) {
    return <Unavailable reason={blockedReason} />;
  }

  function change(next: DraftLine[]) {
    setRefusal(null);
    save(next);
  }

  function setQuantity(productId: string, quantity: number) {
    change(
      lines.map((line) =>
        line.productId === productId ? { ...line, quantity } : line,
      ),
    );
  }

  function add(product: CatalogProduct, quantity: number) {
    const existing = lines.find((line) => line.productId === product.id);

    if (existing) {
      const sum = existing.quantity + quantity;

      if (sum > MAX_QUANTITY) {
        setRefusal("A quantidade somada é maior que o permitido.");
      } else {
        setQuantity(product.id, sum);
      }
    } else if (lines.length >= MAX_DRAFT_LINES) {
      setRefusal(
        `Limite de ${MAX_DRAFT_LINES} produtos distintos atingido. Remova um item para incluir outro.`,
      );
    } else {
      change([
        ...lines,
        {
          productId: product.id,
          quantity,
          erpId: product.erpId,
          description: product.description,
          unit: product.unit,
          unitPriceCents: product.listPriceCents,
          // Search only returns active products.
          active: true,
        },
      ]);
    }
  }

  return (
    <div>
      <h1 className={title}>Pedido {shortId(draft.id)}</h1>
      <p className={`mt-1 break-words ${muted}`}>
        {draft.customer.name} · {draft.customer.erpId}
      </p>
      <Link
        className="mt-1 inline-block text-sm underline"
        to={`/pedidos/novo?clienteId=${encodeURIComponent(draft.customerId)}`}
      >
        Outros rascunhos deste cliente
      </Link>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <dt className={muted}>Total do pedido</dt>
          <dd className="font-semibold">{formatCents(draft.totalCents)}</dd>
        </div>
        <div>
          <dt className={muted}>Crédito disponível</dt>
          <dd className="font-semibold">
            {formatCents(draft.availableCreditCents)}
          </dd>
        </div>
      </dl>
      {exceeded ? (
        <p className={`mt-2 font-medium ${failure}`}>
          O total excede o crédito disponível.
        </p>
      ) : null}

      <p className={`mt-3 ${muted}`} role="status">
        {error
          ? "Há alterações pendentes."
          : pending
            ? "Salvando alterações…"
            : "Alterações salvas"}
      </p>
      {error ? (
        <div className={`mt-2 ${failure}`} role="alert">
          <p>Não foi possível salvar as alterações.</p>
          {isTransient(error) ? (
            <>
              <p>{getFailureReason(error)}</p>
              <button
                className={`${button} mt-2`}
                onClick={retry}
                type="button"
              >
                Tentar novamente
              </button>
            </>
          ) : (
            <p>{getSaveRefusal(error)}</p>
          )}
        </div>
      ) : null}

      <section aria-labelledby="draft-items-title" className="mt-4">
        <h2 className="text-lg font-semibold" id="draft-items-title">
          Itens
        </h2>
        {lines.length === 0 ? (
          <p className="mt-2">Nenhum item no pedido.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {lines.map((line) => {
              const saved = draft.items.find(
                (item) => item.productId === line.productId,
              );

              return (
                <DraftLineItem
                  key={line.productId}
                  line={line}
                  onQuantityChange={(quantity) =>
                    setQuantity(line.productId, quantity)
                  }
                  onRemove={() =>
                    change(
                      lines.filter(
                        ({ productId }) => productId !== line.productId,
                      ),
                    )
                  }
                  subtotalCents={
                    saved?.quantity === line.quantity
                      ? saved.subtotalCents
                      : null
                  }
                />
              );
            })}
          </ul>
        )}
      </section>

      {refusal ? (
        <p className={`mt-4 ${failure}`} role="alert">
          {refusal}
        </p>
      ) : null}
      <ProductSearch
        client={client}
        onAdd={add}
        onSessionRefused={onSessionRefused}
      />
      {/* Reserved for the credit decision and submission actions. */}
      <div id="order-actions" />
    </div>
  );
}

export function DraftEditor({
  actor,
  client,
  draftId,
  onSessionRefused,
}: DraftEditorProps) {
  const { data, error, isFetchedAfterMount, refetch } = useQuery(
    draftQueryOptions(client, actor, draftId),
  );

  useReportSessionRefusal(error, onSessionRefused);

  const blockedReason = error ? getBlockedReason(error) : null;

  if (blockedReason) {
    return <Unavailable reason={blockedReason} />;
  }

  // Editability is verified on every visit before any control is shown.
  if (data && isFetchedAfterMount) {
    return (
      <EditableDraft
        actor={actor}
        client={client}
        draft={data}
        onSessionRefused={onSessionRefused}
      />
    );
  }

  if (error) {
    return (
      <div className={failure} role="alert">
        <p>Não foi possível carregar o rascunho.</p>
        <p>{getFailureReason(error)}</p>
        {isTransient(error) ? (
          <button
            className={`${button} mt-3`}
            onClick={() => void refetch()}
            type="button"
          >
            Tentar novamente
          </button>
        ) : null}
      </div>
    );
  }

  return <p role="status">Carregando rascunho…</p>;
}
