import { useQuery } from "@tanstack/react-query";
import { indicatorsApi } from "../api/indicators.api";
import type { AnalysisHistory } from "../interfaces/indicators";

/** L'API pagine par vingt : le graphique et le tableau ont besoin de tout l'historique. */
async function fetchAllAnalyses(studentId: string) {
  let page = await indicatorsApi.queries.getAnalysisHistory(studentId);
  const items: AnalysisHistory["items"] = [...page.items];
  const { period } = page;
  while (page.nextCursor) {
    page = await indicatorsApi.queries.getAnalysisHistory(
      studentId,
      page.nextCursor,
    );
    items.push(...page.items);
  }
  return { items, period };
}

/** Toutes les analyses d'un apprenant, de la plus récente à la plus ancienne. */
export default function useStudentAnalyses(studentId: string) {
  return useQuery({
    queryKey: ["analysis-history", studentId],
    queryFn: () => fetchAllAnalyses(studentId),
  });
}
