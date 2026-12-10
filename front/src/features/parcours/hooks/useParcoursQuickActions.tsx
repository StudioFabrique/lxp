import { useContext, useState } from "react";
import { ClipboardList, Copy, Download, Trash2 } from "lucide-react";
import { useNavigate } from "react-router";

import type { HeaderAction } from "../../../components/headers/header-actions";
import { AuthContext } from "../../../store/AuthProvider";
import { hasRoleRank } from "../../../utils/helpers/user-role";
import FollowUpFormMissingModal from "../../follow-up-form/components/FollowUpFormMissingModal";
import { useFollowUpFormShortcut } from "../../follow-up-form/useFollowUpFormShortcut";
import ParcoursCreationModal from "../components/create/ParcoursCreationModal";
import DeleteParcoursModal from "../components/delete/DeleteParcoursModal";
import ParcoursExportWarningModal from "../components/export/ParcoursExportWarningModal";
import PublishParcoursModal from "../components/edit/preview/PublishParcoursModal";
import { usePublishParcours } from "./usePublishParcours";
import { useExportParcours } from "./useExportParcours";

type Options = {
  parcoursId: number;
  title: string;
  formationId?: number;
  /** Faux quand l'utilisateur ne gère pas ce parcours : la suppression est masquée. */
  canManage?: boolean;
};

/**
 * « Actions rapides » communes à l'aperçu et à la modification d'un parcours.
 * Les modales sont renvoyées à part : l'en-tête qui porte le menu peut se
 * démonter (mobile) sans les fermer.
 */
export function useParcoursQuickActions({
  parcoursId,
  title,
  formationId,
  canManage = true,
}: Options) {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const isAdmin = hasRoleRank(user, [0, 1]);
  // Même publication que le bouton « Publier » : contrôles, confirmation, puis envoi.
  const publication = usePublishParcours(isAdmin);
  const followUpForm = useFollowUpFormShortcut(parcoursId, publication.request);
  const parcoursExport = useExportParcours();
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const actions: HeaderAction[] = [
    {
      label: "Nouveau parcours à partir de ce modèle",
      icon: Copy,
      onSelect: () => setIsTemplateModalOpen(true),
      permission: { action: "write", object: "parcours" },
      hidden: !formationId,
    },
    {
      label: "Exporter (.zip)",
      icon: Download,
      onSelect: () => parcoursExport.request({ id: parcoursId, title }),
      permission: { action: "read", object: "parcours" },
      hidden: !isAdmin,
    },
    {
      label: "Gérer le formulaire de suivi",
      icon: ClipboardList,
      onSelect: followUpForm.open,
      hidden: !isAdmin,
      pending: followUpForm.isPending,
    },
    {
      label: "Supprimer le parcours",
      icon: Trash2,
      onSelect: () => setIsDeleteModalOpen(true),
      permission: { action: "delete", object: "parcours" },
      hidden: !isAdmin || !canManage,
      danger: true,
    },
  ];

  const modals = (
    <>
      {isTemplateModalOpen && formationId ? (
        <ParcoursCreationModal
          template={{ formationId, parcoursId }}
          onClose={() => setIsTemplateModalOpen(false)}
        />
      ) : null}
      {parcoursExport.parcoursToExport ? (
        <ParcoursExportWarningModal
          parcoursTitle={parcoursExport.parcoursToExport.title}
          isExporting={parcoursExport.isExporting}
          onCancel={parcoursExport.cancel}
          onConfirm={parcoursExport.confirm}
        />
      ) : null}
      {followUpForm.isMissing ? (
        <FollowUpFormMissingModal
          onCancel={followUpForm.close}
          onConfirm={followUpForm.create}
        />
      ) : null}
      {publication.isModalOpen ? (
        <PublishParcoursModal
          parcoursTitle={title}
          isSubmitting={publication.isPublishing}
          hasNoVisibleCourse={publication.hasNoVisibleCourse}
          onConfirm={publication.confirm}
          onCancel={publication.cancel}
        />
      ) : null}
      {isDeleteModalOpen ? (
        <DeleteParcoursModal
          parcours={{ id: parcoursId, title }}
          onClose={() => setIsDeleteModalOpen(false)}
          onDeleted={() => void navigate("/admin/parcours")}
        />
      ) : null}
    </>
  );

  return { actions, modals };
}
