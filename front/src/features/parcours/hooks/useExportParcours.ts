import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { parcoursApi } from "../api/parcours.api";
import { downloadParcoursArchive } from "../helpers/download-parcours-archive";

type ExportableParcours = { id: number; title: string };

/** Export d'un parcours : l'archive n'est demandée qu'après confirmation de l'avertissement sur son contenu. */
export const useExportParcours = () => {
  const [parcoursToExport, setParcoursToExport] =
    useState<ExportableParcours | null>(null);

  const mutation = useMutation({
    mutationFn: (parcours: ExportableParcours) =>
      parcoursApi.mutations.exportParcours(parcours.id),
    onSuccess: ({ archive, contentDisposition }, parcours) => {
      downloadParcoursArchive(archive, contentDisposition, parcours.title);
      setParcoursToExport(null);
      toast.success("Archive du parcours téléchargée.");
    },
    onError: () => toast.error("Le parcours n'a pas pu être exporté."),
  });

  return {
    parcoursToExport,
    isExporting: mutation.isPending,
    request: setParcoursToExport,
    cancel: () => setParcoursToExport(null),
    confirm: () => {
      if (parcoursToExport) mutation.mutate(parcoursToExport);
    },
  };
};
