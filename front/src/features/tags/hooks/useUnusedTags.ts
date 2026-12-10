import { useQuery } from "@tanstack/react-query";
import { tagApi } from "../api/tag.api";

export const unusedTagsKey = ["tags", "unused"] as const;

/** Tags rattachés à aucun contenu, que l'utilisateur peut supprimer. */
export function useUnusedTags() {
  return useQuery({
    queryKey: unusedTagsKey,
    queryFn: tagApi.queries.getUnused,
    // La liste change dès qu'un tag est rattaché ailleurs : relue à chaque affichage.
    refetchOnMount: "always",
  });
}
