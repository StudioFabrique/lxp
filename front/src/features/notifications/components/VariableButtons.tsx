import { cn } from "../../../utils/cn";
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
        .map((variable) => {
          const count = uses[variable.name] ?? 0;
          return (
          <button
            key={variable.name}
            type="button"
            // Une variable utilisée passe en couleur pleine : on voit d'un coup d'œil lesquelles le message emploie.
            className={cn("btn btn-xs gap-1.5", count > 0 ? "btn-primary" : "btn-outline")}
            title={formatVariable(variable.name)}
            onClick={() => onInsert(variable.name)}
          >
            {variableLabel(variable, multipleRecipients)}
            {count > 0 && (
              <>
                <span
                  className="badge badge-xs border-transparent bg-primary-content text-primary"
                  aria-hidden="true"
                >
                  {formatNumber(count)}
                </span>
                <span className="sr-only">{`(utilisée ${formatNumber(count)} fois)`}</span>
              </>
            )}
          </button>
          );
        })}
    </div>
  </fieldset>
);

export default VariableButtons;
