import {
  ChartNoAxesCombined,
  ClipboardList,
  FileText,
  Flag,
  User,
  Users,
} from "lucide-react";

import Modal from "../../../../components/UI/modal/modal";
import ModalDetailList from "../../../../components/UI/modal/modal-detail-list";

type Props = {
  parcoursTitle: string;
  isExporting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

// À tenir aligné avec le contenu de l'archive (api/src/models/parcours/parcours-archive.ts).
const excludedContents = [
  {
    icon: User,
    label: "Les formateurs et contacts du parcours, des modules et des cours",
  },
  { icon: Users, label: "Les groupes et les apprenants rattachés" },
  {
    icon: ChartNoAxesCombined,
    label:
      "La progression, les résultats aux quiz et les évaluations des apprenants",
  },
  {
    icon: FileText,
    label:
      "Les devoirs des cours : consignes, barèmes, fichiers joints et rendus",
  },
  { icon: ClipboardList, label: "Le formulaire de suivi et ses réponses" },
  { icon: Flag, label: "Les signalements de questions de quiz" },
];

export default function ParcoursExportWarningModal({
  parcoursTitle,
  isExporting,
  onCancel,
  onConfirm,
}: Readonly<Props>) {
  return (
    <Modal
      title={`Exporter le parcours « ${parcoursTitle} »`}
      leftLabel="Annuler"
      rightLabel="Exporter (.zip)"
      isSubmitting={isExporting}
      onLeftClick={onCancel}
      onRightClick={onConfirm}
      modalBoxStyle="max-w-xl"
    >
      <p className="py-4">
        L'archive contient le contenu pédagogique du parcours. Les éléments
        suivants ne sont pas inclus :
      </p>
      <ModalDetailList items={excludedContents} />
    </Modal>
  );
}
