import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { getFailureReason } from "@/shared/lib/get-failure-reason";

import {
  getAccessReason,
  getBlockedReason,
  getRefusal,
  getSaveRefusal,
  isNotEditable,
  isRateLimited,
  isTransient,
  notEditableReason,
} from "../lib/failures";
import { shortId } from "../lib/format";
import { useReportSessionRefusal } from "../lib/use-report-session-refusal";
import { draftQueryOptions } from "../queries/order-queries";
import { submissionQueryOptions } from "../queries/submission-queries";
import { useAutosave } from "../queries/use-autosave";
import { useSubmitOrder } from "../queries/use-submit-order";
import { MAX_DRAFT_LINES, MAX_QUANTITY } from "../types/order";
import type {
  CatalogProduct,
  Draft,
  DraftActor,
  DraftLine,
} from "../types/order";
import type { Submission } from "../types/submission";
import { CreditStatus } from "./credit-status";
import { DraftLineItem } from "./draft-line-item";
import { PriceReview } from "./price-review";
import { ProductSearch } from "./product-search";
import { RefusalNotice, uncertainMessage } from "./refusal-notice";
import { Chip } from "./status-chip";
import { button, failure, muted, title } from "./styles";
import { SubmissionStatus } from "./submission-status";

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

// Reads the submission status again; it never starts a submission.
function ConsultButton({ onClick }: { onClick: () => void }) {
  return (
    <button className={`${button} mt-2`} onClick={onClick} type="button">
      Consultar situação
    </button>
  );
}

// The order left the draft, but its submission status could not be read.
function UnreadableStatus({
  orderId,
  onRefresh,
}: {
  orderId: string;
  onRefresh: () => void;
}) {
  return (
    <div>
      <h1 className={title}>Pedido {shortId(orderId)}</h1>
      <div className="mt-4" role="alert">
        <p className={failure}>
          Não foi possível consultar a situação do pedido.
        </p>
        <ConsultButton onClick={onRefresh} />
      </div>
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

type EditableDraftProps = {
  actor: DraftActor;
  client: ApiClient;
  draft: Draft;
  // The state read on this visit, when available.
  submission: Submission | null;
  statusFailed: boolean;
  onRefreshStatus: () => void;
  send: ReturnType<typeof useSubmitOrder>;
  onSessionRefused: () => void;
};

function EditableDraft({
  actor,
  client,
  draft,
  submission,
  statusFailed,
  onRefreshStatus,
  send,
  onSessionRefused,
}: EditableDraftProps) {
  const { pending, error, save, retry } = useAutosave(client, actor, draft.id);
  const [refusal, setRefusal] = useState<string | null>(null);
  // The price review the actor left without approving.
  const [dismissed, setDismissed] = useState<string | null>(null);
  const lines = pending ?? toLines(draft);
  const blockedReason = error ? getBlockedReason(error) : null;

  useReportSessionRefusal(error, onSessionRefused);

  if (blockedReason) {
    return <Unavailable reason={blockedReason} />;
  }

  const saved = !pending && !error;
  const sending = send.isPending;
  // The persisted review and outcome apply only to the revision they name.
  const persisted =
    saved && submission?.draftRevision === draft.draftRevision
      ? submission
      : null;
  const sendError = saved && !sending ? send.error : null;
  const answered = getRefusal(sendError);
  // A result of this visit belongs to the content it was asked for.
  const current = send.variables?.draft === draft;
  // A rate limit proves the backend started nothing.
  const limited = isRateLimited(sendError);
  const rateLimited = current && limited;
  // The request may or may not have reached the server.
  const unknown = sendError !== null && isTransient(sendError) && !limited;
  const unresolved = unknown && statusFailed;
  const result =
    (current ? answered : null) ??
    persisted?.outcome ??
    (current && unknown ? ({ code: "order-send-unavailable" } as const) : null);
  // A refusal without a known code still gets a concise explanation.
  const rejected =
    current && sendError !== null && !answered && !unknown && !rateLimited;
  const block =
    result?.code === "order-credit-blocked" ? result.creditDecision : null;
  const uncertain = unresolved || result?.code === "order-send-uncertain";
  const review = persisted?.priceChange ?? null;
  // New prices whose details could not be read cannot be confirmed yet. The
  // repriced draft is a new content, so the answer itself is checked.
  const reviewUnread = answered?.code === "order-price-changed" && !review;
  const consult = uncertain || reviewUnread;
  const canSend =
    saved &&
    !sending &&
    !block &&
    !consult &&
    draft.items.length > 0 &&
    draft.creditDecision.kind === "allowed";

  function submit(priceConfirmationId?: string) {
    send.submit({
      draft,
      body: { draftRevision: draft.draftRevision, priceConfirmationId },
    });
  }

  function change(next: DraftLine[]) {
    setRefusal(null);
    send.reset();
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

      <CreditStatus block={block} draft={draft}>
        {sending ? (
          <>
            <Chip label="Enviando" />
            <p>Enviando ao ERP…</p>
          </>
        ) : null}
        {rateLimited && sendError ? (
          <p className={failure}>
            Erro de envio. {getFailureReason(sendError)}
          </p>
        ) : null}
        {answered?.code === "order-draft-changed" ? (
          <p className={failure}>
            O rascunho mudou. Revise os itens antes de enviar.
          </p>
        ) : null}
        {rejected ? (
          <p className={failure}>Erro de envio. O servidor recusou o envio.</p>
        ) : null}
        {unresolved ? (
          <>
            <Chip label="Erro de envio" />
            <p className={failure}>{uncertainMessage}</p>
          </>
        ) : reviewUnread ? (
          <p className={failure}>
            Os preços mudaram no ERP. Consulte a situação para revisar os novos
            preços.
          </p>
        ) : result ? (
          <RefusalNotice draft={draft} refusal={result} />
        ) : null}
      </CreditStatus>
      {consult ? (
        <ConsultButton
          onClick={() => {
            send.reset();
            onRefreshStatus();
          }}
        />
      ) : null}
      {canSend ? (
        <button
          className={`${button} mt-2`}
          onClick={() => (review ? setDismissed(null) : submit())}
          type="button"
        >
          {result?.code === "order-send-unavailable"
            ? "Tentar de novo"
            : "Enviar ao ERP"}
        </button>
      ) : null}
      {canSend && review && dismissed !== review.confirmationId ? (
        <PriceReview
          change={review}
          draft={draft}
          onBack={() => setDismissed(review.confirmationId)}
          onConfirm={() => submit(review.confirmationId)}
        />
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

      {/* The reviewed content stays as it is while it is being submitted. */}
      <fieldset className="min-w-0" disabled={sending}>
        <section aria-labelledby="draft-items-title" className="mt-4">
          <h2 className="text-lg font-semibold" id="draft-items-title">
            Itens
          </h2>
          {lines.length === 0 ? (
            <p className="mt-2">Nenhum item no pedido.</p>
          ) : (
            <ul className="mt-2 space-y-3">
              {lines.map((line) => {
                const savedItem = draft.items.find(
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
                      savedItem?.quantity === line.quantity
                        ? savedItem.subtotalCents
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
      </fieldset>
    </div>
  );
}

export function DraftEditor({
  actor,
  client,
  draftId,
  onSessionRefused,
}: DraftEditorProps) {
  const draft = useQuery(draftQueryOptions(client, actor, draftId));
  const status = useQuery(submissionQueryOptions(client, actor, draftId));
  const send = useSubmitOrder(client, actor, draftId);
  // A cached state is shown only after it was verified on this visit.
  const submission =
    status.data && status.isFetchedAfterMount ? status.data : null;
  const previousStatus = useRef(submission?.status);
  const { refetch: refetchDraft } = draft;

  useReportSessionRefusal(draft.error, onSessionRefused);
  useReportSessionRefusal(status.error, onSessionRefused);
  useReportSessionRefusal(send.error, onSessionRefused);

  // An order that returns to the draft state needs its content read again.
  useEffect(() => {
    const previous = previousStatus.current;
    previousStatus.current = submission?.status;

    if (previous && previous !== "DRAFT" && submission?.status === "DRAFT") {
      void refetchDraft();
    }
  }, [submission?.status, refetchDraft]);

  const accessReason =
    getAccessReason(draft.error) ??
    getAccessReason(status.error) ??
    getAccessReason(send.error);

  if (accessReason) {
    return <Unavailable reason={accessReason} />;
  }

  if (submission && submission.status !== "DRAFT") {
    return (
      <SubmissionStatus
        onRecover={() => send.submit({ draft: null, body: {} })}
        onRefresh={() => void status.refetch()}
        error={send.error && !getRefusal(send.error) ? send.error : null}
        pending={send.isPending}
        stale={status.isError}
        submission={submission}
      />
    );
  }

  if (isNotEditable(draft.error)) {
    if (status.isFetching && !submission) {
      return <p role="status">Consultando o envio…</p>;
    }

    return status.isError ? (
      <UnreadableStatus
        onRefresh={() => void status.refetch()}
        orderId={draftId}
      />
    ) : (
      <Unavailable reason={notEditableReason} />
    );
  }

  // Editability is verified on every visit before any control is shown.
  if (draft.data && draft.isFetchedAfterMount) {
    return (
      <EditableDraft
        actor={actor}
        client={client}
        draft={draft.data}
        onRefreshStatus={() => void status.refetch()}
        onSessionRefused={onSessionRefused}
        send={send}
        statusFailed={status.isError}
        submission={submission}
      />
    );
  }

  if (draft.error) {
    return (
      <div className={failure} role="alert">
        <p>Não foi possível carregar o rascunho.</p>
        <p>{getFailureReason(draft.error)}</p>
        {isTransient(draft.error) ? (
          <button
            className={`${button} mt-3`}
            onClick={() => void draft.refetch()}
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
