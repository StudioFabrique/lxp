import { PenLine, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { cn } from "../../../utils/cn";
import { formatNumber } from "../../../utils/helpers/format-number";
import { followUpLimits, type FollowUpFormValues } from "../follow-up-form.schema";
import QuestionChoicesDrawer from "./QuestionChoicesDrawer";
import QuestionTypeCards from "./QuestionTypeCards";
import ModifiedIndicator from "../../../components/form/ModifiedIndicator";

type Props = {
  index: number;
  /** La dernière question garde son numéro plein ; les précédentes passent en contour. */
  isLast: boolean;
  /** Absent pour la seule question du formulaire. */
  onRemove?: () => void;
};

const QuestionFields = ({ index, isLast, onRemove }: Props) => {
  const id = useId();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<FollowUpFormValues>();
  const type = useWatch({ control, name: `questions.${index}.type` });
  const choices = useWatch({ control, name: `questions.${index}.choices` });
  const labelError = errors.questions?.[index]?.label;
  const hasChoicesError = Boolean(errors.questions?.[index]?.choices);
  const filledChoices = (choices ?? []).filter((choice) => choice.value.trim());

  return (
    <div className="flex flex-col gap-3 border-b border-base-300 pb-6">
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg border border-primary text-sm font-bold",
            isLast ? "bg-primary text-primary-content" : "text-primary",
          )}
          aria-hidden="true"
        >
          {formatNumber(index + 1)}
        </span>
        <label htmlFor={id} className="text-lg font-bold text-primary">
          Question {formatNumber(index + 1)} *
<ModifiedIndicator name={`questions.${index}`} format={(question) => (question as { label?: string } | undefined)?.label} />        </label>
        {onRemove && (
          <button
            type="button"
            className="btn btn-square btn-ghost btn-sm ml-auto text-error"
            aria-label={`Supprimer la question ${formatNumber(index + 1)}`}
            onClick={onRemove}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <textarea
        {...register(`questions.${index}.label`)}
        id={id}
        rows={1}
        // La hauteur suit le nombre de lignes saisies, sans poignée de redimensionnement.
        className={cn(
          "textarea field-sizing-content min-h-12 w-full resize-none py-3",
          labelError && "textarea-error",
        )}
        maxLength={followUpLimits.label}
        aria-invalid={Boolean(labelError)}
        aria-describedby={labelError ? `${id}-error` : undefined}
        placeholder="Saisissez votre question"
      />
      {labelError && (
        <p id={`${id}-error`} role="alert" className="text-xs text-error">
          {labelError.message}
        </p>
      )}

      <QuestionTypeCards
        index={index}
        selected={type}
        onChoiceSelected={() => setIsDrawerOpen(true)}
      />

      {type === "choice" && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {filledChoices.map((choice, choiceIndex) => (
            <span key={choiceIndex} className="badge badge-outline badge-primary h-8 rounded-field px-3 text-sm font-semibold">
              {choice.value}
            </span>
          ))}
          <button
            type="button"
            className="btn btn-dash btn-primary btn-sm text-sm"
            aria-haspopup="dialog"
            onClick={() => setIsDrawerOpen(true)}
          >
            <PenLine className="size-4" aria-hidden="true" />
            Modifier les choix
          </button>
          {hasChoicesError && (
            <p role="alert" className="text-xs text-error">
              Complétez les choix proposés.
            </p>
          )}
        </div>
      )}
      {type === "choice" && (
        <QuestionChoicesDrawer
          id={`${id}-choices`}
          questionIndex={index}
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
        />
      )}
    </div>
  );
};

export default QuestionFields;
