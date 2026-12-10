import { useQuery } from "@tanstack/react-query";
import { studentFollowUpApi, studentFollowUpKeys } from "./api/student-follow-up.api";

/** Prochain formulaire de suivi à remplir par l'apprenant, `null` s'il n'y en a pas. */
export function usePendingFollowUp(enabled: boolean) {
  const query = useQuery({
    queryKey: studentFollowUpKeys.pending(),
    queryFn: studentFollowUpApi.pending,
    enabled,
  });
  return {
    form: query.data?.[0] ?? null,
    isError: query.isError,
    isLoading: query.isLoading,
    retry: () => void query.refetch(),
  };
}
