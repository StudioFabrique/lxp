import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { ActivityResource } from "../../../../../../../../src/utils/interfaces/activity";
import { z } from "zod";
import { regexGeneric } from "../../../../../../../config/constantes";
import FormInput from "../../../../../../../components/form/FormInput";
import ModifiedFieldsProvider from "../../../../../../../components/form/ModifiedFieldsProvider";
import { useHasFormChanges } from "../../../../../../../components/form/useHasFormChanges";
import DisabledReason from "../../../../../../../components/UI/disabled-reason";
import { NO_CHANGES_REASON } from "../../../../../../../components/form/save-block-reasons";
import { confirmChanges } from "../../../../../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../../../../../components/UI/changes-confirmation/describe-changes";

const schema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Le nom de la ressource est requis.")
    .trim()
    .min(1, "Ce champ est obligatoire.")
    .regex(regexGeneric, {
      message: "Le nom de la ressource contient des caractères non autorisés.",
    }),
});

type ResourceFormData = z.infer<typeof schema>;

type Props = {
  resource: ActivityResource;
  onSubmit: (value: string, id: number) => void;
  onCancel: () => void;
};

function ResourceUpdate({ resource, onSubmit, onCancel }: Readonly<Props>) {
  const {
    control,
    register,
    handleSubmit: rhfHandleSubmit,
    formState: { errors },
    reset,
  } = useForm<ResourceFormData>({
    resolver: zodResolver(schema),
    defaultValues: { label: "" },
  });

  const hasChanges = useHasFormChanges(control);

  useEffect(() => {
    reset({ label: resource.label });
  }, [reset, resource]);

  const handleSubmit = rhfHandleSubmit(async (formValues) => {
    const changes = describeChanges({ label: resource.label }, formValues, {
      label: "Nom de la ressource",
    });
    if (!(await confirmChanges(changes))) return;
    onSubmit(formValues.label, resource.id);
  });

  return (
    <ModifiedFieldsProvider control={control}>
      <div className="modal modal-open  " role="dialog">
        <form className="modal-box" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-y-4">
            <h2>Modification du nom de la ressource</h2>
            <FormInput
              name="label"
              label="Nom de la ressource *"
              register={register}
              error={errors.label}
            />
            <span className="flex justify-center items-center gap-x-2">
              <p className="text-xs">
                Si vous souhaitez modifier le fichier de la ressource : veuillez
                effacer la ressource et créez en une nouvelle.
              </p>
            </span>

            <span className="flex justify-end items-center gap-x-4">
              <button
                className="btn btn-secondary btn-outline"
                type="button"
                onClick={onCancel}
              >
                Annuler
              </button>
              <DisabledReason
                reason={hasChanges ? undefined : NO_CHANGES_REASON}
                position="left"
              >
                <button
                  className="btn btn-primary"
                  type="submit"
                  disabled={!hasChanges}
                >
                  Modifier
                </button>
              </DisabledReason>
            </span>
          </div>
        </form>
      </div>
    </ModifiedFieldsProvider>
  );
}

export default ResourceUpdate;
