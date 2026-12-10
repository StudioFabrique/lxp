import { useMutation, useQuery } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { LoaderCircle } from "lucide-react";
import toast from "react-hot-toast";

import TableActionsModal from "../../../components/table/TableActionsModal";
import { formatNumber } from "../../../utils/helpers/format-number";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { tagApi } from "../api/tag.api";

type Props = {
  onClose: () => void;
  onDeleted: () => void;
};

/** Confirme la suppression des tags qui ne sont rattachés à aucun contenu. */
export default function DeleteUnusedTagsModal({
  onClose,
  onDeleted,
}: Readonly<Props>) {
  const unused = useQuery({
    queryKey: ["tags", "unused"],
    queryFn: tagApi.queries.getUnused,
    // La liste change dès qu'un tag est rattaché : toujours relue à l'ouverture.
    gcTime: 0,
  });
  const deletion = useMutation({
    mutationFn: tagApi.mutations.deleteUnused,
    onSuccess: (count) => {
      toast.success(`${formatNumber(count)} tag(s) supprimé(s)`);
      onDeleted();
      onClose();
    },
    onError: (error: AxiosError) =>
      toast.error(
        getApiErrorMessage(error, "Impossible de supprimer les tags"),
      ),
  });
  const names = unused.data?.map((tag) => tag.name) ?? [];

  let description = "Recherche des tags inutilisés…";
  if (unused.isError) {
    description = "Les tags inutilisés n'ont pas pu être recherchés.";
  } else if (unused.data) {
    description = names.length
      ? `${formatNumber(names.length)} tag(s) ne sont rattachés à aucun contenu et vont être supprimé(s).`
      : "Tous les tags sont utilisés : il n'y a rien à supprimer.";
  }

  return (
    <TableActionsModal
      isOpen
      onCancel={onClose}
      isPending={deletion.isPending}
      title="Supprimer tous les tags inutilisés"
      description={description}
      descList={names.length ? names : undefined}
    >
      {unused.isError ? (
        <button
          type="button"
          className="btn btn-primary btn-md"
          onClick={() => void unused.refetch()}
        >
          Réessayer
        </button>
      ) : (
        <button
          type="button"
          className="btn btn-error btn-md"
          disabled={!names.length || deletion.isPending}
          onClick={() => deletion.mutate()}
        >
          {unused.isPending || deletion.isPending ? (
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          ) : null}
          Supprimer
        </button>
      )}
    </TableActionsModal>
  );
}
