import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getChurnRisk, updateChurnContact } from "../api/churn-risk-endpoints";
import type { ChurnRiskList } from "../types/churn-risk";

export function useChurnRiskList(
  client: ApiClient,
  viewerId: string,
  sellerId = "",
  segment = "",
) {
  return useQuery({
    queryKey: ["churn-risk", "list", viewerId, sellerId, segment],
    queryFn: ({ signal }) => getChurnRisk(client, sellerId, segment, signal),
    retry: false,
    placeholderData: (previous, query) =>
      query?.queryKey[2] === viewerId ? keepPreviousData(previous) : undefined,
  });
}

export function useChurnRisk(
  client: ApiClient,
  viewerId: string,
  sellerId: string,
  segment: string,
) {
  const queryClient = useQueryClient();
  const scope = ["churn-risk", "list", viewerId] as const;
  const list = useChurnRiskList(client, viewerId, sellerId, segment);
  const contact = useMutation({
    mutationFn: ({
      customerCode,
      undo,
    }: {
      customerCode: string;
      undo: boolean;
    }) => updateChurnContact(client, customerCode, undo),
    onSuccess: async (value, { customerCode }) => {
      await queryClient.cancelQueries({ queryKey: scope });
      queryClient.setQueriesData<ChurnRiskList>(
        { queryKey: scope },
        (current) =>
          current && {
            ...current,
            items: current.items.map((item) =>
              item.customerCode === customerCode
                ? { ...item, contact: value }
                : item,
            ),
          },
      );
      await queryClient.invalidateQueries({ queryKey: scope });
    },
  });
  return { list, contact };
}
