import { Link } from "react-router";
import { ChevronRight, Rocket } from "lucide-react";
import Modal from "../../../../components/UI/modal/modal";

type Props = {
  parcours: { id: number; title: string }[];
  onClose: () => void;
};

/** Parcours auxquels l'apprenant est rattaché : chacun ouvre son aperçu. */
export default function StudentParcoursModal({ parcours, onClose }: Readonly<Props>) {
  return (
    <Modal
      title="Parcours de l'apprenant"
      onLeftClick={onClose}
      leftLabel="Fermer"
      closeButtonAtTop
      modalBoxStyle="w-11/12 max-w-lg max-h-[90vh] overflow-y-auto"
    >
      <ul className="mt-4 flex flex-col gap-2">
        {parcours.map((item) => (
          <li key={item.id}>
            <Link
              to={`/admin/parcours/view/${item.id}`}
              className="flex items-center gap-3 rounded-xl border border-base-300 bg-base-100 px-4 py-3 transition-colors hover:border-primary hover:bg-base-200"
            >
              <Rocket className="size-5 shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate font-medium">{item.title}</span>
              <ChevronRight className="size-5 shrink-0 text-base-content/60" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
