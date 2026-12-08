import { formatTitle } from "../../../../utils/helpers/text-helpers";
import type { FormationChoice } from "./FormationCardPicker";

type Props = {
  formation: FormationChoice;
  onChange: () => void;
};

/** Résumé sur une ligne de la formation choisie, à la hauteur de la barre de pagination. */
const SelectedFormationCard = ({ formation, onChange }: Props) => (
  <div className="flex h-12 items-center justify-between gap-3 rounded-box border border-primary bg-primary/10 pl-4 pr-2">
    <span className="min-w-0 truncate text-sm font-bold">
      {formatTitle(formation.title)}
    </span>
    <button
      type="button"
      className="btn btn-sm btn-outline btn-primary shrink-0"
      onClick={onChange}
    >
      Changer de formation
    </button>
  </div>
);

export default SelectedFormationCard;
