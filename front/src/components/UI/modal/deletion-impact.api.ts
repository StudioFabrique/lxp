import apiClient from "../../../lib/axios";
import type { DeletionImpact, DeletionType } from "./deletion-details";

export async function getDeletionImpact(
  type: DeletionType,
  id: number | string,
) {
  const response = await apiClient.get<DeletionImpact>(
    `/deletion-impact/${type}/${id}`,
  );
  return response.data;
}
