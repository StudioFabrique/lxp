import { useQuery } from "@tanstack/react-query";
import { studentFollowUpApi, studentFollowUpKeys } from "./api/student-follow-up.api";

/** Identifiant du formulaire à remplir sur ce parcours, `null` s'il n'y en a pas (ou plus). */
export function useParcoursFollowUp(parcoursId: number, enabled: boolean) {
  const { data } = useQuery({
    queryKey: studentFollowUpKeys.parcours(parcoursId),
    queryFn: () => studentFollowUpApi.byParcours(parcoursId),
    enabled: enabled && Number.isInteger(parcoursId) && parcoursId > 0,
  });
  return enabled && data && !data.answeredAt ? data.formId : null;
}
