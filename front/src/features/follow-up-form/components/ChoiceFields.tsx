import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { cn } from "../../../utils/cn";
import { formatNumber } from "../../../utils/helpers/format-number";
import { followUpLimits, type FollowUpFormValues } from "../follow-up-form.schema";
import ModifiedIndicator from "../../../components/form/ModifiedIndicator";

const ChoiceFields = ({ questionIndex }: { questionIndex: number }) => {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<FollowUpFormValues>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: `questions.${questionIndex}.choices`,
  });

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-sm font-bold">Choix proposés *<ModifiedIndicator name={`questions.${questionIndex}.choices`} /></legend>
      <div className="flex flex-col gap-3">
        {fields.map((field, index) => {
          const error = errors.questions?.[questionIndex]?.choices?.[index]?.value;
          const errorId = `${field.id}-error`;
          return (
            <div key={field.id} className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <input
                  {...register(`questions.${questionIndex}.choices.${index}.value`)}
                  className={cn("input w-full min-w-0 flex-1", error && "input-error")}
                  aria-label={`Choix ${formatNumber(index + 1)}`}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? errorId : undefined}
                  maxLength={followUpLimits.choice}
                  placeholder={`Choix ${formatNumber(index + 1)}`}
                />
                <button
                  type="button"
                  className="btn btn-square btn-ghost btn-sm text-error"
                  aria-label={`Supprimer le choix ${formatNumber(index + 1)}`}
                  disabled={fields.length <= followUpLimits.minChoices}
                  onClick={() => remove(index)}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
              {error && (
                <p id={errorId} role="alert" className="text-xs text-error">
                  {error.message}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <button
        type="button"
        className="btn btn-dash btn-sm self-start"
        disabled={fields.length >= followUpLimits.maxChoices}
        onClick={() => append({ value: "" })}
      >
        <Plus className="size-4" aria-hidden="true" />
        Ajouter un choix
      </button>
    </fieldset>
  );
};

export default ChoiceFields;
