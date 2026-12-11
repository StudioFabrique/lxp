import { UseFormRegister, FieldErrors } from "react-hook-form";
import FormInput from "../../../../../components/form/FormInput";
import FormTextarea from "../../../../../components/form/FormTextarea";
import type { ModuleCreateFormValues } from "../../../parcours.schema";
import QuestionMarkTooltip from "../../../../../components/UI/question-mark-tooltip/question-mark-tooltip";
import { HelpCircle } from "lucide-react";

const QUIZ_HELP =
  "Obligatoire pour enregistrer le module, même sans IA : ces instructions servent à générer le quiz diagnostique. Exemple : questionnaire diagnostique en français, au ton clair et pédagogique, centré sur les prérequis et composé uniquement de questions auto-corrigeables.";

type Props = {
  /** Champ affiché sous le titre (ex. durée du module). */
  children?: React.ReactNode;
  /** Contenu affiché à gauche du titre (ex. image du module). */
  header?: React.ReactNode;
  register: UseFormRegister<ModuleCreateFormValues>;
  errors: FieldErrors<ModuleCreateFormValues>;
};

function ModuleFields({
  register,
  errors,
  children,
  header,
}: Readonly<Props>) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-start gap-5 sm:flex-row">
        {header}
        <div className="flex w-full min-w-0 flex-col gap-3 sm:flex-1">
          <FormInput
            label="Titre du module *"
            name="title"
            placeholder="Ex : Javascript"
            register={register}
            error={errors.title}
          />
          {children}
        </div>
      </div>

      <div>
        <FormTextarea
          label="Description"
          name="description"
          register={register}
          error={errors.description}
        />
      </div>

      <FormTextarea
        label="Instructions pour le quiz *"
        name="quizInstructions"
        register={register}
        error={errors.quizInstructions}
        labelAddon={
          <QuestionMarkTooltip tooltipValue={QUIZ_HELP}>
            <span className="flex" tabIndex={0} role="img" aria-label={QUIZ_HELP}>
              <HelpCircle className="size-4 text-base-content/60" />
            </span>
          </QuestionMarkTooltip>
        }
      />
    </div>
  );
}

export default ModuleFields;
