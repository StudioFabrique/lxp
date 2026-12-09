import {
  formatVariable,
  notificationVariables,
  variableLabel,
  type NotificationVariable,
} from "../notification-variables";

type Props = {
  variables: readonly NotificationVariable[];
  /** Plusieurs destinataires : les libellés par destinataire passent au pluriel. */
  multipleRecipients?: boolean;
  onInsert: (name: NotificationVariable) => void;
};

const VariableButtons = ({ variables, multipleRecipients = false, onInsert }: Props) => (
  <fieldset>
    <legend className="mb-2 text-sm font-bold">Insérer une variable</legend>
    <div className="flex flex-wrap gap-2">
      {notificationVariables
        .filter(({ name }) => variables.includes(name))
        .map((variable) => (
          <button
            key={variable.name}
            type="button"
            className="btn btn-outline btn-xs"
            title={formatVariable(variable.name)}
            onClick={() => onInsert(variable.name)}
          >
            {variableLabel(variable, multipleRecipients)}
          </button>
        ))}
    </div>
  </fieldset>
);

export default VariableButtons;
