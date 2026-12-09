import { formatNumber } from "../../../utils/helpers/format-number";
import { formatTitle } from "../../../utils/helpers/text-helpers";
import type { MessageFormValues } from "../notification.schema";
import type { TargetGroup } from "../notification.types";

type Props = {
  values: MessageFormValues;
  group: TargetGroup | undefined;
};

/** Les vrais destinataires du message : le groupe visé, ou chaque personne choisie. */
const PreviewRecipients = ({ values, group }: Props) => {
  if (group) {
    return (
      <p>
        Destinataires : groupe {formatTitle(group.name)} (apprenants :{" "}
        {formatNumber(group.studentCount)})
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <p>Nombre de destinataires : {formatNumber(values.recipients.length)}</p>
      <ul className="flex max-h-24 flex-wrap gap-2 overflow-y-auto" aria-label="Destinataires">
        {values.recipients.map((recipient) => (
          <li key={recipient.id} className="badge badge-soft badge-primary">
            {recipient.name}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default PreviewRecipients;
