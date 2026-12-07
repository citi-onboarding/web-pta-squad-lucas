import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { FormEvent } from "react";

import { SectionHeader } from "@/shared/components/section-header";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { checkFile } from "../lib/check-file";
import { getFailureMessage } from "../lib/failure-message";
import { getOpenDraftFailure } from "../lib/open-draft-failure";
import { emptyReviewState } from "../lib/order-review";
import { openDraftMutationOptions } from "../queries/open-draft-mutation";
import { triageMutationOptions } from "../queries/triage-mutation";
import type { PendingLine } from "../types/triage";
import type { OpenRequest } from "./order-review";
import { TriageDocument } from "./triage-document";
import { TriageFilePicker } from "./triage-file-picker";
import { TriageProcessing } from "./triage-processing";
import { TriageProposal } from "./triage-proposal";

// How long the filled modules stay before the page turns into the review: a
// beat to see the answer arrive, not a wait for it. The answer is already in.
const SETTLE_MS = 700;

const reducedMotion = "(prefers-reduced-motion: reduce)";

export type TriageScreenProps = {
  apiClient: ApiClient;
  // Lets the application check the session again when the triage is refused.
  onUnauthorized: () => void;
  // The application opens the order builder; the screen only reports the draft.
  onDraftOpened: (orderId: string, pendingLines: PendingLine[]) => void;
};

export function TriageScreen({
  apiClient,
  onUnauthorized,
  onDraftOpened,
}: TriageScreenProps) {
  const [file, setFile] = useState<File>();
  // A refused file is explained only once the person asks to send it.
  const [isRefusalShown, setIsRefusalShown] = useState(false);
  // The chosen customer stays on screen only and is never sent.
  const [chosenId, setChosenId] = useState<string>();
  // The temporary address of the shown PDF, for opening it in another tab.
  const [viewUrl, setViewUrl] = useState<string>();
  // The product choices and sum confirmations also stay on screen only.
  const [reviewState, setReviewState] = useState(emptyReviewState);
  const { mutate, reset, data, error, isPending } = useMutation({
    ...triageMutationOptions(apiClient),
    onError: (failure) => {
      if (failure instanceof ApiError && failure.status === 401) {
        onUnauthorized();
      }
    },
  });

  const opening = useMutation({
    ...openDraftMutationOptions(apiClient),
    onError: (failure) => {
      if (failure instanceof ApiError && failure.status === 401) {
        onUnauthorized();
      }
    },
  });
  // One draft id per review, kept while the person retries after a failure.
  const draftId = useRef<string | null>(null);
  const openingNow = useRef(false);

  function openDraft({ customerId, items, pendingLines }: OpenRequest) {
    if (openingNow.current) {
      return;
    }

    openingNow.current = true;
    draftId.current ??= crypto.randomUUID();
    opening.mutate(
      { draftId: draftId.current, customerId, items },
      {
        onSuccess: ({ id }) => onDraftOpened(id, pendingLines),
        onSettled: () => {
          openingNow.current = false;
        },
      },
    );
  }

  function resetReview() {
    setChosenId(undefined);
    setReviewState(emptyReviewState);
    draftId.current = null;
    opening.reset();
  }

  // The answer whose review is already on screen.
  const [revealed, setRevealed] = useState<typeof data>();

  // The answer turns the processing picture into the review workspace, with no
  // click: the shapes of the document and of the information carry over.
  useEffect(() => {
    if (!data) return;

    let fallback: number | undefined;
    const calm = window.matchMedia?.(reducedMotion).matches ?? false;
    const show = () => {
      if (calm || !document.startViewTransition) {
        setRevealed(data);
        return;
      }

      document.startViewTransition(() => flushSync(() => setRevealed(data)));
      // A page that cannot paint, such as one in a hidden tab, still gets it.
      fallback = window.setTimeout(() => setRevealed(data), 600);
    };
    const timer = window.setTimeout(
      show,
      calm || !document.startViewTransition ? 0 : SETTLE_MS,
    );

    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(fallback);
    };
  }, [data]);

  function chooseFile(chosen: File | undefined) {
    setFile(chosen);
    // Use the PDF MIME type regardless of what the selected file declares.
    setViewUrl(
      chosen && !checkFile(chosen)
        ? URL.createObjectURL(chosen.slice(0, chosen.size, "application/pdf"))
        : undefined,
    );
    setIsRefusalShown(false);
    resetReview();
    reset();
  }

  const fileProblem = file ? checkFile(file) : null;
  const shownFile = fileProblem ? undefined : file;
  useEffect(() => {
    if (viewUrl) return () => URL.revokeObjectURL(viewUrl);
  }, [viewUrl]);

  function send(event: FormEvent) {
    event.preventDefault();

    if (!file) {
      return;
    }

    if (fileProblem) {
      setIsRefusalShown(true);
    } else {
      resetReview();
      mutate(file);
    }
  }

  const failure =
    (isRefusalShown && fileProblem) ||
    (error ? getFailureMessage(error) : null);

  function fileState() {
    if (failure) {
      return isRefusalShown && fileProblem
        ? "Arquivo recusado"
        : "Triagem não concluída";
    }
    if (data) return "Proposta pronta para conferência";
    if (!file) return "Aguardando documento";
    return fileProblem ? "Arquivo selecionado" : "Arquivo pronto para envio";
  }

  // With a proposal on screen, the page turns from sending into checking.
  const isReviewing = Boolean(data) && revealed === data;
  // From the send until the review: the document is being read, then the
  // answer is shown for a beat.
  const isProcessing = isPending || (Boolean(data) && !isReviewing);
  const hasViewer = navigator.pdfViewerEnabled !== false;
  const stateDot = failure
    ? "bg-status-blocked"
    : data
      ? "bg-status-active"
      : "bg-slate-400";

  return (
    <main
      className={`mx-auto flex w-full shrink-0 grow flex-col px-4 ${
        isReviewing ? "max-w-7xl py-6" : "max-w-5xl py-10"
      }`}
      data-surface="tinted"
    >
      <div
        className={
          isReviewing ? "flex flex-wrap items-baseline gap-x-4 gap-y-1" : ""
        }
      >
        <h1
          className={`text-brand-navy font-semibold tracking-tight ${isReviewing ? "text-2xl" : "text-3xl"}`}
        >
          Triagem de documentos
        </h1>
        <p
          className={`text-text-secondary text-sm ${isReviewing ? "" : "mt-1"}`}
        >
          Envie um documento para análise e classificação.
        </p>
      </div>

      {/* The children keep their places in both layouts, so that neither the
          file control nor the viewer is mounted again. */}
      <div
        className={
          isReviewing
            ? "border-border-default bg-surface-card mt-4 grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-lg border lg:h-[calc(100dvh-9.5rem)] lg:min-h-[32rem] lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] lg:grid-rows-[auto_minmax(0,1fr)]"
            : `mt-8 grid grow gap-6 ${shownFile && !isProcessing ? "lg:grid-cols-2" : ""}`
        }
      >
        <form
          className={
            isReviewing
              ? "bg-surface-institutional order-1 flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 lg:col-span-2"
              : "border-border-default bg-surface-card flex min-w-0 flex-col overflow-hidden rounded-lg border"
          }
          // Kept mounted, so that the file and the send stay as they are.
          hidden={isProcessing}
          onSubmit={send}
        >
          {isReviewing ? null : (
            <SectionHeader
              aside="Documento PDF"
              icon="fileText"
              title="Nova triagem"
            />
          )}
          <div
            className={`flex min-w-0 grow flex-col ${isReviewing ? "basis-72 py-1" : "p-5"}`}
          >
            <TriageFilePicker
              compact={isReviewing}
              // Another file must not start a second request meanwhile.
              disabled={isPending}
              file={file}
              isAccepted={Boolean(shownFile)}
              onChoose={chooseFile}
              onNavy={isReviewing}
            />
            {failure ? (
              <p
                className="animate-results-in mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900 motion-reduce:animate-none"
                role="alert"
              >
                {failure}
              </p>
            ) : null}
          </div>
          <div
            className={`flex flex-wrap items-center justify-between gap-3 ${
              isReviewing
                ? "gap-x-6"
                : "border-border-default border-t px-4 py-3"
            }`}
          >
            <div
              className={`flex min-w-0 items-center gap-2 text-sm ${
                isReviewing
                  ? "text-on-navy-muted"
                  : "text-text-secondary flex-1 basis-48"
              }`}
            >
              {isPending ? (
                <span
                  aria-hidden="true"
                  className={`size-4 shrink-0 animate-spin rounded-full border-2 motion-reduce:animate-none ${
                    isReviewing
                      ? "border-white/30 border-t-white"
                      : "border-border-default border-t-brand-navy"
                  }`}
                />
              ) : (
                <>
                  <span
                    aria-hidden="true"
                    className={`size-2 shrink-0 rounded-full ${stateDot}`}
                  />
                  <span>{fileState()}</span>
                </>
              )}
              <p role="status">
                {isPending
                  ? "Analisando o documento. Isso pode levar cerca de um minuto."
                  : null}
              </p>
            </div>
            {isReviewing && hasViewer ? (
              <a
                className="shrink-0 text-sm font-medium text-white underline-offset-2 hover:underline"
                href={viewUrl}
                rel="noopener"
                target="_blank"
              >
                Abrir em nova aba
              </a>
            ) : null}
            <button
              className={
                isReviewing
                  ? "rounded-md border border-white/30 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10 disabled:opacity-50 motion-reduce:transition-none"
                  : "bg-action hover:bg-action-hover disabled:bg-surface-track disabled:text-text-muted ml-auto rounded-md px-4 py-2 text-sm font-medium text-white transition-colors motion-reduce:transition-none"
              }
              disabled={!file || isPending}
              type="submit"
            >
              {isReviewing ? "Reanalisar" : "Enviar para triagem"}
            </button>
          </div>
        </form>

        {isProcessing && file ? (
          <TriageProcessing
            fileName={file.name}
            result={isPending ? null : (data ?? null)}
          />
        ) : null}
        {data && isReviewing ? (
          <TriageProposal
            chosenId={chosenId}
            className="triage-vt-info order-3 lg:order-none lg:col-start-2 lg:row-start-2"
            isOpeningDraft={opening.isPending}
            onChoose={setChosenId}
            onOpenDraft={openDraft}
            onReviewStateChange={setReviewState}
            openDraftFailure={
              opening.error ? getOpenDraftFailure(opening.error) : null
            }
            result={data}
            reviewState={reviewState}
          />
        ) : null}
        {shownFile && !isProcessing ? (
          <TriageDocument
            file={shownFile}
            reviewing={isReviewing}
            url={viewUrl}
          />
        ) : null}
      </div>
    </main>
  );
}
