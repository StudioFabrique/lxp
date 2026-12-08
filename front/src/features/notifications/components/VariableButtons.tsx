import {
  formatVariable,
  notificationVariables,
  type NotificationVariable,
} from "../notification-variables";

type Props = {
  variables: readonly NotificationVariable[];
  onInsert: (name: NotificationVariable) => void;
};

const VariableButtons = ({ variables, onInsert }: Props) => (
  <fieldset>
    <legend className="mb-2 text-sm font-bold">Insérer une variable</legend>
    <div className="flex flex-wrap gap-2">
      {notificationVariables
        .filter(({ name }) => variables.includes(name))
        .map(({ name, label }) => (
          <button
            key={name}
            type="button"
            className="btn btn-outline btn-xs"
            title={formatVariable(name)}
            onClick={() => onInsert(name)}
          >
            {label}
          </button>
        ))}
    </div>
  </fieldset>
);

export default VariableButtons;
