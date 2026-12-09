import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { RequestFailure } from "@/shared/components/request-failure";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { useKeptFailure } from "@/shared/lib/use-kept-failure";

import { isSessionRefusal } from "../lib/failures";
import { detailTexts } from "../lib/tracked-order-texts";
import { useReportSessionRefusal } from "../lib/use-report-session-refusal";
import { trackedOrderQueryOptions } from "../queries/tracked-order-queries";
import type { DraftActor } from "../types/order";
import { BackToOrdersLink } from "./back-to-orders-link";
import { OrderDetail } from "./order-detail";
import { compactButton, failureBox } from "./styles";

type OrderDetailPageProps = {
  actor: Pick<DraftActor, "id" | "role">;
  client: ApiClient;
  orderId: string;
  onSessionRefused: () => void;
};

// One screen for a missing order, another user's and a malformed ID, so that
// none of them can be told apart.
function UnavailableOrder() {
  return (
    <div className="flex flex-col gap-6">
      <BackToOrdersLink />
      <div className="border-border-default bg-surface-card rounded-lg border px-6 py-10 text-center">
        <h1 className="text-text-primary text-base font-semibold">
          {detailTexts.unavailable}
        </h1>
      </div>
    </div>
  );
}

function TrackedOrderView({
  actor,
  client,
  orderId,
  onSessionRefused,
}: OrderDetailPageProps) {
  const query = useQuery(trackedOrderQueryOptions(client, actor, orderId));
  const { data: order, error } = query;
  const load = useKeptFailure(orderId, query);
  // Decided on the kept failure, which outlasts a re-read: reading again
  // clears the error of a query without data.
  const status =
    load.failure instanceof ApiError ? load.failure.status : undefined;
  // A shown order stays after any failure but a refusal; 404 is handled below.
  const failure =
    order && !isSessionRefusal(load.failure) ? null : load.failure;

  useReportSessionRefusal(error, onSessionRefused);

  if (status === 404) {
    return <UnavailableOrder />;
  }

  return (
    <div className="flex flex-col gap-6">
      <BackToOrdersLink />
      {failure ? (
        <RequestFailure
          buttonClassName={compactButton}
          className={failureBox}
          error={failure}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
          title={detailTexts.loadFailed}
        />
      ) : order ? (
        <OrderDetail order={order} />
      ) : (
        <>
          <p className="sr-only" role="status">
            {detailTexts.loading}
          </p>
          <div
            aria-hidden="true"
            className="flex animate-pulse flex-col gap-6 motion-reduce:animate-none"
          >
            <div>
              <div className="bg-surface-track h-8 w-56 rounded" />
              <div className="bg-surface-track mt-2 h-4 w-72 rounded" />
            </div>
            <div className="border-border-default bg-surface-card h-[118px] rounded-lg border" />
            <div className="border-border-default bg-surface-card overflow-hidden rounded-lg border">
              <div className="bg-surface-institutional h-[50px]" />
              <div className="h-40" />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function OrderDetailPage(props: OrderDetailPageProps) {
  // An ID that is not a UUID names no order, so nothing is requested.
  return z.uuid().safeParse(props.orderId).success ? (
    <TrackedOrderView {...props} />
  ) : (
    <UnavailableOrder />
  );
}
