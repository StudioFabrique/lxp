import { UseFormRegister, FieldErrors } from "react-hook-form";
import FormInput from "../../../../../components/form/FormInput";
import FormTextarea from "../../../../../components/form/FormTextarea";
import type { ModuleCreateFormValues } from "../../../parcours.schema";
import QuestionMarkTooltip from "../../../../../components/UI/question-mark-tooltip/question-mark-tooltip";
import { HelpCircle } from "lucide-react";

const QUIZ_HELP =
  "Obligatoire pour enregistrer le module, même sans IA : ces instructions servent à générer le quiz diagnostique. Exemple : questionnaire diagnostique en français, au ton clair et pédagogique, centré sur les prérequis et composé uniquement de questions auto-corrigeables.";

type Props = {
  /** Champ affiché à côté du titre (ex. durée du module). */
  children?: React.ReactNode;
  /** Contenu affiché en tête du formulaire, à gauche (ex. image du module). */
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
      {header}

      <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
        <div className="min-w-0">
          <FormInput
            label="Titre du module *"
            name="title"
            placeholder="Ex : Javascript"
            register={register}
            error={errors.title}
          />
        </div>
        {children}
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
