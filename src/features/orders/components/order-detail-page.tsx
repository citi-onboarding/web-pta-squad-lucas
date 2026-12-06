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
import { button, failure as failureTone, muted } from "./styles";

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
    <>
      <BackToOrdersLink />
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
    <>
      <BackToOrdersLink />
      {failure ? (
        <RequestFailure
          buttonClassName={button}
          className={failureTone}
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
