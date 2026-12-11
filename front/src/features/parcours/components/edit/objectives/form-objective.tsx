import { FC } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { descriptionFormSchema } from "../../../parcours.schema";
import { showFormErrors } from "../../../../../components/form/form-errors";
import Objective from "../../../../../../src/utils/interfaces/objective";
import BoxWrapper from "../../../../../../src/components/wrappers/BoxWrapper";
import DrawerFormButtons from "../../../../../components/UI/drawer-form-buttons/drawer-form-buttons.component";
import { cn } from "../../../../../utils/cn";
import { useHasFormChanges } from "../../../../../components/form/useHasFormChanges";
import { NO_CHANGES_REASON, EMPTY_FORM_REASON } from "../../../../../components/form/save-block-reasons";
import { confirmChanges } from "../../../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../../../components/UI/changes-confirmation/describe-changes";
import { useUnsavedChanges } from "../../../../../components/UI/unsaved-changes/useUnsavedChanges";

type Props = {
  objective?: Objective;
  onCloseDrawer: (id: string) => void;
  onSubmit: (objective: Objective) => void;
};

const FormObjective: FC<Props> = ({ objective, onCloseDrawer, onSubmit }) => {
  const form = useForm({
    resolver: zodResolver(descriptionFormSchema),
    defaultValues: { description: objective?.description ?? "" },
  });
  const hasChanges = useHasFormChanges(form.control);
  const error = Boolean(form.formState.errors.description);

  /**
   * ferme le drawer lorsqu'on click sur le bouton annuler
   * le drawer est identifié par la présence ou non de la propriété "skill"
   */
  const handleCancel = () => {
    onCloseDrawer(objective ? "update-objective" : "add-objective");
    if (!objective) {
      form.reset();
    }
  };

  const listChanges = (values: Parameters<Parameters<typeof form.handleSubmit>[0]>[0]) => {
    const changes = describeChanges(form.formState.defaultValues, values, {
      description: "Objectif de parcours",
    });
    return changes;
  };
  useUnsavedChanges(() =>
    objective ? listChanges(form.getValues()) : [],
  );

  /**
   * soumet la nouvelle compétence, reset le formulaire et ferme le drawer
   * @param event FormEvent
   */
  const handleSubmit = form.handleSubmit(async (values) => {
    if (objective) {
      const changes = listChanges(values);
      if (!(await confirmChanges(changes))) return;
    }
    onSubmit({ id: objective?.id, description: values.description });
    form.reset();
    onCloseDrawer(objective ? "update-objective" : "add-objective");
  }, showFormErrors);

  // définit le style du champ du formulaire en fonction de sa validité
  const style = "textarea w-full focus:outline-none bg-secondary/20";
  const textareaStyle = cn(style, error && "textarea-error");

  return (
    <div className="flex min-h-full flex-col gap-y-4">
      <form className="flex flex-1 flex-col gap-y-4 px-4" onSubmit={handleSubmit}>
        <BoxWrapper>
          <div className="flex flex-col gap-y-2">
            <label htmlFor="description">Objectif de parcours *</label>
            <textarea
              aria-invalid={error}
              className={textareaStyle}
              id="description"
              {...form.register("description")}
            />
          </div>
        </BoxWrapper>
        <DrawerFormButtons onCancel={handleCancel} disabled={!hasChanges} disabledReason={objective ? NO_CHANGES_REASON : EMPTY_FORM_REASON} />
      </form>
    </div>
  );
};

export default FormObjective;
