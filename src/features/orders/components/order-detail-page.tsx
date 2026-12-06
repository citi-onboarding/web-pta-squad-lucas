import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { isSessionRefusal } from "../lib/failures";
import { detailTexts } from "../lib/tracked-order-texts";
import { useKeptFailure } from "../lib/use-kept-failure";
import { useReportSessionRefusal } from "../lib/use-report-session-refusal";
import { trackedOrderQueryOptions } from "../queries/tracked-order-queries";
import type { DraftActor } from "../types/order";
import { OrderDetail } from "./order-detail";
import { RequestFailure } from "./request-failure";
import { muted } from "./styles";

type OrderDetailPageProps = {
  actor: Pick<DraftActor, "id" | "role">;
  client: ApiClient;
  orderId: string;
  onSessionRefused: () => void;
};

function BackLink() {
  return (
    <Link className="underline" to="/pedidos">
      {detailTexts.back}
    </Link>
  );
}

// One screen for a missing order, another user's and a malformed ID, so that
// none of them can be told apart.
function UnavailableOrder() {
  return (
    <>
      <BackLink />
      <h1 className="mt-4 text-xl font-semibold">{detailTexts.unavailable}</h1>
    </>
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
  // The kept failure outlasts a re-read, which clears the query's own error.
  const status =
    load.failure instanceof ApiError ? load.failure.status : undefined;
  // A refusal hides the order, also one read before.
  const failure =
    order && !isSessionRefusal(load.failure) ? null : load.failure;

  useReportSessionRefusal(error, onSessionRefused);

  if (status === 404) {
    return <UnavailableOrder />;
  }

  return (
    <>
      <BackLink />
      {failure ? (
        <RequestFailure
          error={failure}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
          title={detailTexts.loadFailed}
        />
      ) : order ? (
        <OrderDetail order={order} />
      ) : (
        <p className={`${muted} mt-4`} role="status">
          {detailTexts.loading}
        </p>
      )}
    </>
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
