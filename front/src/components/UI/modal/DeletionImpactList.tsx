import { useQuery } from "@tanstack/react-query";
import { getDeletionDetails, type DeletionType } from "./deletion-details";
import { getDeletionImpact } from "./deletion-impact.api";
import ModalDetailList from "./modal-detail-list";

/** L'identifiant d'un utilisateur est une chaîne (MongoDB). */
type Props = { type: DeletionType; id: number | string };

/**
 * Ce qu'une suppression emporte, avec le nombre d'éléments concernés. La liste
 * s'affiche aussitôt ; sans réponse de l'API, elle reste sans les nombres.
 */
export default function DeletionImpactList({ type, id }: Readonly<Props>) {
  const { data } = useQuery({
    queryKey: ["deletion-impact", type, id],
    queryFn: () => getDeletionImpact(type, id),
    // Les nombres doivent refléter l'état au moment de supprimer.
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });

  return <ModalDetailList items={getDeletionDetails(type, data)} />;
}
