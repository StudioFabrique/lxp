import { X } from "lucide-react";
import { useFormContext, useWatch } from "react-hook-form";
import { formatNumber } from "../../../utils/helpers/format-number";
import { formatTitle } from "../../../utils/helpers/text-helpers";
import type { MessageFormValues } from "../notification.schema";
import type { TargetGroup } from "../notification.types";

/** Rappel compact des destinataires choisis. Leur absence est signalée par une notification. */
const AudienceSelection = ({ groups }: { groups: TargetGroup[] }) => {
  const {
    control,
    setValue,
    formState: { isSubmitted },
  } = useFormContext<MessageFormValues>();
  const [audience, recipients, groupId] = useWatch({
    control,
    name: ["audience", "recipients", "groupId"],
  });
  const group = audience === "group" ? groups.find((item) => item.id === groupId) : undefined;
  const selected = audience === "group" ? [] : recipients;
  const remove = (id: string) =>
    setValue(
      "recipients",
      recipients.filter((item) => item.id !== id),
      { shouldDirty: true, shouldValidate: isSubmitted },
    );

  if (!group && selected.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      {group && (
        <p className="text-sm">
          Destinataires : groupe {formatTitle(group.name)} (apprenants :{" "}
          {formatNumber(group.studentCount)})
        </p>
      )}
      {selected.length > 0 && (
        <>
          <p className="text-sm">
            {audience === "students" ? "Étudiants" : "Formateurs"} sélectionnés :{" "}
            {formatNumber(selected.length)}
          </p>
          <ul className="flex max-h-24 flex-wrap gap-2 overflow-y-auto">
            {selected.map((recipient) => (
              <li key={recipient.id}>
                <button
                  type="button"
                  className="btn btn-soft btn-primary btn-xs"
                  onClick={() => remove(recipient.id)}
                  aria-label={`Retirer ${recipient.name}`}
                >
                  {recipient.name}
                  <X className="size-3" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default AudienceSelection;
