import { useState } from "react";
import { createPortal } from "react-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, UserCog } from "lucide-react";
import Modal from "../../../components/UI/modal/modal";
import BoxWrapper from "../../../components/wrappers/BoxWrapper";
import { cn } from "../../../utils/cn";
import { showFormErrors } from "../../../components/form/form-errors";
import RoleLabelsFields from "../../role/components/role-labels/RoleLabelsFields";
import {
  formValuesToRoleLabels,
  roleLabelsToFormValues,
  type RoleLabels,
  type RoleLabelsFormValues,
} from "../../role/helpers/role-labels";
import { roleLabelsSchema } from "../../role/role-labels.schema";
import ModifiedFieldsProvider from "../../../components/form/ModifiedFieldsProvider";
import { NO_CHANGES_REASON } from "../../../components/form/save-block-reasons";
import { confirmChanges } from "../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../components/UI/changes-confirmation/describe-changes";
import { useUnsavedChanges } from "../../../components/UI/unsaved-changes/useUnsavedChanges";

type Props = {
  /** Libellés actuellement enregistrés pour l'instance. */
  labels: RoleLabels;
  disabled?: boolean;
  /** Renseigné : le bouton est désactivé et cette raison s'affiche au survol. */
  blockedReason?: string;
  /** Enregistre les libellés ; renvoie `true` quand le serveur a confirmé. */
  onSave: (labels: RoleLabels) => Promise<boolean>;
};

const FORM_ID = "instance-role-labels-form";

/** Carte des noms de rôles et modale d'édition, avec le même formulaire que l'onboarding. */
export default function RoleLabelsSettings({
  labels,
  disabled,
  blockedReason,
  onSave,
}: Readonly<Props>) {
  const [isOpen, setIsOpen] = useState(false);
  const form = useForm<RoleLabelsFormValues>({
    resolver: zodResolver(roleLabelsSchema),
    defaultValues: roleLabelsToFormValues(labels),
  });
  const { isDirty, isSubmitting, errors } = form.formState;

  const open = () => {
    // Repart des libellés enregistrés : une saisie abandonnée n'est pas conservée.
    form.reset(roleLabelsToFormValues(labels));
    setIsOpen(true);
  };

  const listChanges = (submitted: RoleLabelsFormValues) => {
    const changes = describeChanges(roleLabelsToFormValues(labels), submitted, {
      admin: "Administration",
      team: "Accompagnement",
      student: "Apprentissage",
      visitor: "Consultation",
    });
    return changes;
  };
  useUnsavedChanges(() =>
    isOpen ? listChanges(form.getValues()) : [],
  );

  const submit = form.handleSubmit(async (submitted) => {
    const changes = listChanges(submitted);
    if (!(await confirmChanges(changes))) return;
    if (await onSave(formValuesToRoleLabels(submitted))) setIsOpen(false);
  }, showFormErrors);

  return (
    <>
      <BoxWrapper className="@container h-auto w-full shrink-0 overflow-visible">
        <div className="flex h-full items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <span className="shrink-0 rounded-xl bg-primary/10 p-3 text-primary">
              <UserCog className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold">Noms des rôles</h2>
              <p className="text-sm text-base-content/70">
                {Object.values(labels).join(", ")}
              </p>
            </div>
          </div>
          <div
            className={cn("ml-auto flex", blockedReason && "tooltip tooltip-left")}
            data-tip={blockedReason}
          >
            {blockedReason && <span className="sr-only">{blockedReason}</span>}
            <button
              type="button"
              className="btn btn-primary normal-case @max-xl:btn-square"
              onClick={open}
              disabled={disabled || Boolean(blockedReason)}
            >
              <Pencil className="size-4" aria-hidden="true" />
              <span className="sr-only @xl:not-sr-only">Modifier les noms</span>
            </button>
          </div>
        </div>
      </BoxWrapper>

      {isOpen &&
        createPortal(
          <Modal
            title="Nommer les rôles"
            leftLabel="Annuler"
            rightLabel="Enregistrer"
            onLeftClick={() => setIsOpen(false)}
            onRightClick={submit}
            isSubmitting={isSubmitting}
            rightDisabled={!isDirty}
rightDisabledReason={NO_CHANGES_REASON}
            rightClassName="btn-primary"
            modalBoxStyle="w-11/12 max-w-3xl"
          >
            <p className="mt-2 text-sm text-base-content/65">
              Choisissez les noms affichés pour chaque rôle dans la
              plateforme.
            </p>
            <ModifiedFieldsProvider control={form.control}>
<form
              id={FORM_ID}
              noValidate
              className="mt-4 flex flex-col gap-5"
              onSubmit={submit}
            >
              <RoleLabelsFields
                register={(field) => form.register(field)}
                errors={errors}
                disabled={isSubmitting}
              />
            </form>
</ModifiedFieldsProvider>
          </Modal>,
          document.body,
        )}
    </>
  );
}
