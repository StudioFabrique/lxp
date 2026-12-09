import { formatNumber } from "../../../utils/helpers/format-number";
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
  /** Nombre d'utilisations de chaque variable dans l'objet et le message. */
  uses: Readonly<Partial<Record<NotificationVariable, number>>>;
  onInsert: (name: NotificationVariable) => void;
};

const VariableButtons = ({ variables, multipleRecipients = false, uses, onInsert }: Props) => (
  <fieldset>
    <legend className="mb-2 text-sm font-bold">Insérer une variable</legend>
    <div className="flex flex-wrap gap-2">
      {notificationVariables
        .filter(({ name }) => variables.includes(name))
        .map((variable) => (
          <button
            key={variable.name}
            type="button"
            className="btn btn-outline btn-xs gap-1.5"
            title={formatVariable(variable.name)}
            onClick={() => onInsert(variable.name)}
          >
            {variableLabel(variable, multipleRecipients)}
            <span className="badge badge-primary badge-xs" aria-hidden="true">
              {formatNumber(uses[variable.name] ?? 0)}
            </span>
            <span className="sr-only">
              {`(utilisée ${formatNumber(uses[variable.name] ?? 0)} fois)`}
            </span>
          </button>
        ))}
    </div>
  </fieldset>
);

export default VariableButtons;
