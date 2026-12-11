import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { LineIcon } from "@/shared/components/line-icon";
import { SectionHeader } from "@/shared/components/section-header";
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
import { judgedAmounts } from "../lib/judged-amounts";
import { useReportSessionRefusal } from "../lib/use-report-session-refusal";
import { draftQueryOptions } from "../queries/order-queries";
import { submissionQueryOptions } from "../queries/submission-queries";
import { useAutosave } from "../queries/use-autosave";
import { useSubmitOrder } from "../queries/use-submit-order";
import { MAX_DRAFT_LINES, MAX_QUANTITY } from "../types/order";
import type {
  CatalogProduct,
  CreditBreakdown,
  Draft,
  DraftActor,
  DraftLine,
} from "../types/order";
import type { Submission } from "../types/submission";
import { BackLink } from "./back-link";
import { DraftLineItem } from "./draft-line-item";
import { Notice, Spinner } from "./notice";
import { DraftSummary } from "./draft-summary";
import { ForwardToFinance } from "./forward-to-finance";
import { PriceReview } from "./price-review";
import { ProductSearch } from "./product-search";
import {
  RefusalNotice,
  uncertainMessage,
  uncertainNote,
} from "./refusal-notice";
import { cell, head, outlineButton, panel } from "./styles";
import { SubmissionStatus } from "./submission-status";

type DraftEditorProps = {
  actor: DraftActor;
  client: ApiClient;
  draftId: string;
  // A hook of the application: the limit and what is committed for a customer.
  // It stays outside this feature because the customer card belongs to another.
  useCreditBreakdown: (customerId: string) => CreditBreakdown | undefined;
  onSessionRefused: () => void;
};

function Unavailable({ reason }: { reason: string }) {
  return (
    <div className="flex flex-col gap-4">
      <BackLink to="/clientes">Voltar aos clientes</BackLink>
      <h1 className="text-brand-navy text-3xl font-semibold tracking-tight">
        Rascunho de pedido
      </h1>
      <Notice tone="error">
        <p>{reason}</p>
      </Notice>
    </div>
  );
}

// Reads the submission status again; it never starts a submission.
function ConsultButton({ onClick }: { onClick: () => void }) {
  return (
    <button className={`${outlineButton} mt-2`} onClick={onClick} type="button">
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
    <div className="flex flex-col gap-4">
      <BackLink to="/clientes">Voltar aos clientes</BackLink>
      <h1 className="text-brand-navy text-3xl font-semibold tracking-tight">
        Pedido{" "}
        <span className="font-mono tabular-nums">{shortId(orderId)}</span>
      </h1>
      <Notice tone="error">
        <p className="font-semibold">
          Não foi possível consultar a situação do pedido.
        </p>
        <ConsultButton onClick={onRefresh} />
      </Notice>
    </div>
  );
}

// The lines in order, with the ones just removed still in their old places.
function withLeaving(
  lines: DraftLine[],
  leaving: { line: DraftLine; index: number }[],
): (DraftLine | { ghost: DraftLine })[] {
  const merged: (DraftLine | { ghost: DraftLine })[] = [...lines];

  for (const { line, index } of leaving) {
    merged.splice(Math.min(index, merged.length), 0, { ghost: line });
  }

  return merged;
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
  onForwardAttempt: () => void;
  send: ReturnType<typeof useSubmitOrder>;
  useCreditBreakdown: DraftEditorProps["useCreditBreakdown"];
  onSessionRefused: () => void;
};

function EditableDraft({
  actor,
  client,
  draft,
  submission,
  statusFailed,
  onRefreshStatus,
  onForwardAttempt,
  send,
  useCreditBreakdown,
  onSessionRefused,
}: EditableDraftProps) {
  const { pending, error, save, retry } = useAutosave(client, actor, draft.id);
  const breakdown = useCreditBreakdown(draft.customerId);
  const [refusal, setRefusal] = useState<string | null>(null);
  // The price review the actor left without approving.
  const [dismissed, setDismissed] = useState<string | null>(null);
  // A product just added or incremented is marked once its save is confirmed.
  const [flashId, setFlashId] = useState<string | null>(null);
  const awaitingFlash = useRef<string | null>(null);
  // Lines just removed, kept on screen for a moment while they fade out.
  const [leaving, setLeaving] = useState<{ line: DraftLine; index: number }[]>(
    [],
  );
  const lines = pending ?? toLines(draft);
  const blockedReason = error ? getBlockedReason(error) : null;
  const saved = !pending && !error;

  useEffect(() => {
    if (!saved || awaitingFlash.current === null) return;

    setFlashId(awaitingFlash.current);
    awaitingFlash.current = null;

    const timer = window.setTimeout(() => setFlashId(null), 1000);

    return () => window.clearTimeout(timer);
  }, [saved]);

  useReportSessionRefusal(error, onSessionRefused);

  if (blockedReason) {
    return <Unavailable reason={blockedReason} />;
  }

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
  // Finance may release an amount block, whether the ERP refused this revision
  // or the synchronized credit keeps the send disabled (RN-03).
  const judged = judgedAmounts(draft, block);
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

    // Marked later, when the save that this change starts is confirmed.
    awaitingFlash.current = product.id;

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

  const distinct = lines.length;
  let disabledReason: string | null = null;

  if (!saved) {
    disabledReason = error
      ? "Salve as alterações pendentes antes de enviar."
      : "Aguarde o salvamento das alterações.";
  } else if (draft.items.length === 0) {
    disabledReason = "Inclua ao menos um produto para enviar.";
  } else if (block || draft.creditDecision.kind !== "allowed") {
    disabledReason = "O crédito ou a situação do cliente impede o envio.";
  } else if (consult) {
    disabledReason = "Consulte a situação do envio antes de enviar.";
  }

  return (
    <div className="flex flex-col gap-6">
      <BackLink to={`/clientes/${encodeURIComponent(draft.customerId)}`}>
        Ficha do cliente
      </BackLink>

      <header className="bg-surface-institutional flex flex-wrap items-start justify-between gap-x-6 gap-y-3 rounded-lg px-5 py-4">
        <div className="flex min-w-0 flex-[1_1_18rem] items-start gap-3">
          <span className="mt-1">
            <LineIcon name="shoppingCart" size="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl leading-8 font-semibold tracking-tight text-white">
              Montagem do pedido
            </h1>
            <p className="text-on-navy-muted mt-1 text-sm break-words">
              {draft.customer.name} ·{" "}
              <span className="font-mono tabular-nums">
                {draft.customer.erpId}
              </span>{" "}
              · Pedido{" "}
              <span className="font-mono tabular-nums">
                {shortId(draft.id)}
              </span>
            </p>
          </div>
        </div>
        <div className="text-sm sm:text-right">
          <p
            className={`inline-flex items-center gap-2 font-medium ${error ? "text-[#fda29b]" : "text-white"}`}
            role="status"
          >
            {error ? (
              "Há alterações pendentes."
            ) : pending ? (
              <>
                <Spinner />
                Salvando alterações…
              </>
            ) : (
              <>
                <svg
                  aria-hidden="true"
                  className="text-status-active h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path d="m5 12 5 5L20 7" />
                </svg>
                Alterações salvas
              </>
            )}
          </p>
          <p className="mt-1">
            <Link
              className="text-on-navy-muted hover:text-white focus-visible:outline-2 focus-visible:outline-white"
              to={`/pedidos/novo?clienteId=${encodeURIComponent(draft.customerId)}`}
            >
              Outros rascunhos deste cliente
            </Link>
          </p>
        </div>
      </header>

      {error ? (
        <Notice tone="error" title="Não foi possível salvar as alterações.">
          {isTransient(error) ? (
            <>
              <p>{getFailureReason(error)}</p>
              <button
                className={`${outlineButton} mt-2`}
                onClick={retry}
                type="button"
              >
                Tentar novamente
              </button>
            </>
          ) : (
            <p>{getSaveRefusal(error)}</p>
          )}
        </Notice>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
        {/* The reviewed content stays as it is while it is being submitted. */}
        <fieldset className="flex min-w-0 flex-col gap-6" disabled={sending}>
          {refusal ? (
            <Notice tone="error">
              <p>{refusal}</p>
            </Notice>
          ) : null}
          <ProductSearch
            client={client}
            onAdd={add}
            onSessionRefused={onSessionRefused}
          />
          <section aria-labelledby="draft-items-title" className={panel}>
            <SectionHeader
              aside={`${distinct} de ${MAX_DRAFT_LINES} itens`}
              icon="shoppingCart"
              title="Itens do pedido"
              titleId="draft-items-title"
            />
            {lines.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-text-primary text-sm font-semibold">
                  Nenhum item no pedido.
                </p>
                <p className="text-text-muted mt-1 text-sm">
                  Use a busca acima para incluir produtos.
                </p>
              </div>
            ) : (
              <div
                aria-label="Itens do pedido"
                className="focus-visible:outline-brand-navy relative overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2"
                role="region"
                tabIndex={0}
              >
                <table className="w-full min-w-[34rem] text-left text-sm">
                  <thead className="border-border-default bg-surface-table-head text-text-secondary border-b text-xs">
                    <tr>
                      <th className={head} scope="col">
                        Produto
                      </th>
                      <th className={`${head} text-right`} scope="col">
                        Preço unitário
                      </th>
                      <th className={`${head} text-right`} scope="col">
                        Quantidade
                      </th>
                      <th className={`${head} text-right`} scope="col">
                        Subtotal
                      </th>
                      <th className="w-12" scope="col">
                        <span className="sr-only">Remover</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {withLeaving(lines, leaving).map((entry) => {
                      if ("ghost" in entry) {
                        return (
                          <tr
                            aria-hidden="true"
                            className="order-row-leaving border-border-default border-b align-top"
                            key={`leaving-${entry.ghost.productId}`}
                          >
                            <td className={cell}>
                              <p className="font-medium break-words">
                                {entry.ghost.description}
                              </p>
                            </td>
                            <td className={cell} colSpan={4} />
                          </tr>
                        );
                      }

                      const line = entry;
                      const savedItem = draft.items.find(
                        (item) => item.productId === line.productId,
                      );

                      return (
                        <DraftLineItem
                          flash={flashId === line.productId}
                          key={line.productId}
                          line={line}
                          onQuantityChange={(quantity) =>
                            setQuantity(line.productId, quantity)
                          }
                          onRemove={() => {
                            const index = lines.indexOf(line);

                            setLeaving((current) => [
                              ...current,
                              { line, index },
                            ]);
                            window.setTimeout(
                              () =>
                                setLeaving((current) =>
                                  current.filter(
                                    (entry) => entry.line !== line,
                                  ),
                                ),
                              200,
                            );
                            change(
                              lines.filter(
                                ({ productId }) => productId !== line.productId,
                              ),
                            );
                          }}
                          subtotalCents={
                            savedItem?.quantity === line.quantity
                              ? savedItem.subtotalCents
                              : null
                          }
                        />
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </fieldset>

        <DraftSummary
          block={block}
          breakdown={breakdown}
          canSend={canSend}
          disabledReason={disabledReason}
          draft={draft}
          onSend={() => (review ? setDismissed(null) : submit())}
          sendLabel={
            sending
              ? "Enviando…"
              : result?.code === "order-send-unavailable"
                ? "Tentar de novo"
                : "Enviar ao ERP"
          }
          sending={sending}
        >
          {sending ? (
            <Notice busy role="status" tone="info">
              <p>Enviando ao ERP…</p>
            </Notice>
          ) : null}
          {judged && saved && !sending ? (
            <ForwardToFinance
              actor={actor}
              client={client}
              items={draft.items}
              onAttempt={onForwardAttempt}
              onSessionRefused={onSessionRefused}
              priceChange={review}
              customer={draft.customer}
              draftRevision={draft.draftRevision}
              judged={judged}
              orderId={draft.id}
            />
          ) : null}
          {rateLimited && sendError ? (
            <Notice tone="error" title="Erro de envio">
              <p>{getFailureReason(sendError)}</p>
            </Notice>
          ) : null}
          {answered?.code === "order-draft-changed" ? (
            <Notice tone="warning">
              <p>O rascunho mudou. Revise os itens antes de enviar.</p>
            </Notice>
          ) : null}
          {rejected ? (
            <Notice tone="error" title="Erro de envio">
              <p>O servidor recusou o envio.</p>
            </Notice>
          ) : null}
          {unresolved ? (
            <Notice tone="error" title="Erro de envio">
              <p>{uncertainMessage}</p>
              <p>{uncertainNote}</p>
            </Notice>
          ) : reviewUnread ? (
            <Notice tone="warning">
              <p>
                Os preços mudaram no ERP. Consulte a situação para revisar os
                novos preços.
              </p>
            </Notice>
          ) : result ? (
            <RefusalNotice draft={draft} refusal={result} />
          ) : null}
          {consult ? (
            <ConsultButton
              onClick={() => {
                send.reset();
                onRefreshStatus();
              }}
            />
          ) : null}
        </DraftSummary>
      </div>

      {canSend && review && dismissed !== review.confirmationId ? (
        <PriceReview
          change={review}
          draft={draft}
          onBack={() => setDismissed(review.confirmationId)}
          onConfirm={() => submit(review.confirmationId)}
        />
      ) : null}
    </div>
  );
}

export function DraftEditor({
  actor,
  client,
  draftId,
  useCreditBreakdown,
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

  // A forward whose result is unknown, or that the server refused, may have
  // left the order with finance: its detail then takes the seller.
  const forwardAttempted = useRef(false);
  const navigate = useNavigate();
  const notEditable = isNotEditable(draft.error);

  useEffect(() => {
    if (forwardAttempted.current && notEditable) {
      void navigate(`/pedidos/${encodeURIComponent(draftId)}`);
    }
  }, [notEditable, draftId, navigate]);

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

  const answered = submission && submission.status !== "DRAFT";

  // The first send is open: the circuit takes the screen until it is answered.
  if (send.isPending && send.variables?.draft && !answered) {
    return (
      <SubmissionStatus
        error={null}
        onRecover={() => undefined}
        onRefresh={() => undefined}
        orderId={draftId}
        pending
        stale={false}
        submission={null}
      />
    );
  }

  if (submission && answered) {
    return (
      <SubmissionStatus
        orderId={draftId}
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
      return (
        <Notice busy role="status" tone="info">
          <p>Consultando o envio…</p>
        </Notice>
      );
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
        onForwardAttempt={() => {
          forwardAttempted.current = true;
        }}
        onRefreshStatus={() => void status.refetch()}
        onSessionRefused={onSessionRefused}
        send={send}
        statusFailed={status.isError}
        submission={submission}
        useCreditBreakdown={useCreditBreakdown}
      />
    );
  }

  if (draft.error) {
    return (
      <div className="flex flex-col gap-4">
        <BackLink to="/clientes">Voltar aos clientes</BackLink>
        <Notice tone="error" title="Não foi possível carregar o rascunho.">
          <p>{getFailureReason(draft.error)}</p>
          {isTransient(draft.error) ? (
            <button
              className={`${outlineButton} mt-2`}
              onClick={() => void draft.refetch()}
              type="button"
            >
              Tentar novamente
            </button>
          ) : null}
        </Notice>
      </div>
    );
  }

  return (
    <>
      <p className="sr-only" role="status">
        Carregando rascunho…
      </p>
      <div
        aria-hidden="true"
        className="flex animate-pulse flex-col gap-6 motion-reduce:animate-none"
      >
        <div className="bg-surface-institutional h-[72px] rounded-lg" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
          <div className={`${panel} h-64`}>
            <div className="bg-surface-institutional h-[50px]" />
          </div>
          <div className={`${panel} h-64`}>
            <div className="bg-surface-institutional h-[50px]" />
          </div>
        </div>
      </div>
    </>
  );
}
