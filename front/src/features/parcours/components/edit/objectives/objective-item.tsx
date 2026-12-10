import { FC } from "react";

import Objective from "../../../../../../src/utils/interfaces/objective";
import EditIcon from "../../../../../../src/components/UI/svg/edit-icon";
import DeleteIcon from "../../../../../../src/components/UI/svg/delete-icon.component";
import ParcoursItemCard from "../parcours-item-card";
import { formatNumber } from "../../../../../utils/helpers/format-number";
import { useRoleLabels } from "../../../../role/hooks/useRoleLabels";

type Props = {
  objective: Objective;
  /** Rang dans la liste, affiché sur la carte. */
  position: number;
  onDelete: (id: number) => void;
  onUpdate: (id: number) => void;
  readOnly?: boolean;
};

const ObjectiveItem: FC<Props> = ({
  objective,
  position,
  onDelete,
  onUpdate,
  readOnly,
}) => {
  const { teamLabel } = useRoleLabels();
  const handleUpdate = () => {
    onUpdate(objective.id!);
  };

  return (
    <ParcoursItemCard
      leading={formatNumber(position)}
      text={objective.description}
      actions={
        <>
          <button
            className="btn btn-ghost btn-square btn-sm text-primary"
            type="button"
            onClick={handleUpdate}
            aria-label="modification de l'objectif"
            disabled={readOnly}
            title={
              readOnly ? `Lecture seule pour le rôle « ${teamLabel} »` : undefined
            }
          >
            <div className="size-5">
              <EditIcon />
            </div>
          </button>
          <button
            className="btn btn-ghost btn-square btn-sm text-error"
            type="button"
            onClick={() => onDelete(objective.id!)}
            aria-label="suppression de l'objectif"
            disabled={readOnly}
            title={
              readOnly ? `Lecture seule pour le rôle « ${teamLabel} »` : undefined
            }
          >
            <div className="size-5">
              <DeleteIcon />
            </div>
          </button>
        </>
      }
    />
  );
};

export default ObjectiveItem;
