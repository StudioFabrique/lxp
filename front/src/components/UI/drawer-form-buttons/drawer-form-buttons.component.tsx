import { FC } from "react";
import DisabledReason from "../disabled-reason";

type Props = {
  onCancel: () => void;
  disabled?: boolean;
  disabledReason?: string;
};

const DrawerFormButtons: FC<Props> = ({
  onCancel,
  disabled = false,
  disabledReason,
}) => {
  return (
    <div className="mt-auto flex w-full justify-between pt-4">
      <button
        className="btn btn-outline btn-sm btn-primary font-normal w-32"
        type="reset"
        onClick={onCancel}
      >
        Annuler
      </button>
      <DisabledReason
        reason={disabled ? disabledReason : undefined}
        position="left"
      >
        <button className="btn btn-primary btn-sm w-32" disabled={disabled}>
          Valider
        </button>
      </DisabledReason>
    </div>
  );
};

export default DrawerFormButtons;
