import { AlignLeft, Gauge, ListChecks, type LucideIcon } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { cn } from "../../../utils/cn";
import {
  questionTypeLabels,
  questionTypes,
  type FollowUpFormValues,
  type FollowUpQuestionType,
} from "../follow-up-form.schema";

const details: Record<FollowUpQuestionType, { icon: LucideIcon; description: string }> = {
  free: { icon: AlignLeft, description: "L'apprenant rédige sa réponse" },
  choice: { icon: ListChecks, description: "L'apprenant choisit parmi vos propositions" },
  scale: { icon: Gauge, description: "L'apprenant donne une note" },
};

type Props = {
  index: number;
  selected: FollowUpQuestionType;
  /** Appelé lorsque l'utilisateur vient de choisir le QCM. */
  onChoiceSelected: () => void;
};

const QuestionTypeCards = ({ index, selected, onChoiceSelected }: Props) => {
  const { register } = useFormContext<FollowUpFormValues>();
  const field = register(`questions.${index}.type`, {
    onChange: (event) => {
      if (event.target.value === "choice") onChoiceSelected();
    },
  });

  return (
    <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <legend className="sr-only">Type de réponse</legend>
      {questionTypes.map((type) => {
        const Icon = details[type].icon;
        const isSelected = type === selected;
        return (
          <label
            key={type}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-box border p-3 transition-colors focus-within:ring-2 focus-within:ring-primary",
              isSelected
                ? "border-primary bg-primary/10"
                : "border-base-300 bg-base-200 hover:border-primary/50",
            )}
          >
            <input {...field} type="radio" className="sr-only" value={type} />
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-lg",
                isSelected ? "bg-primary text-primary-content" : "bg-base-100 text-primary",
              )}
              aria-hidden="true"
            >
              <Icon className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold">{questionTypeLabels[type]}</span>
              <span className="block text-xs text-base-content/70">
                {details[type].description}
              </span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
};

export default QuestionTypeCards;
