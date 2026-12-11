import { followUpFormListPath } from "../follow-up-form.paths";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Plus, Undo2 } from "lucide-react";
import { useId } from "react";
import { FormProvider, useFieldArray, useForm } from "react-hook-form";
import { Link } from "react-router";
import FloatingBottomNavigation from "../../../components/buttons/FloatingBottomNavigation";
import PermissionGuard from "../../../components/guards/PermissionGuard";
import {
  emptyQuestion,
  followUpFormSchema,
  followUpLimits,
  toPayload,
  type FollowUpFormValues,
} from "../follow-up-form.schema";
import type {
  FollowUpFormParcours,
  FollowUpFormPayload,
} from "../follow-up-form.types";
import QuestionFields from "./QuestionFields";
import SendDelayField from "./SendDelayField";
import ModifiedFieldsProvider from "../../../components/form/ModifiedFieldsProvider";
import { useHasFormChanges } from "../../../components/form/useHasFormChanges";
import DisabledReason from "../../../components/UI/disabled-reason";
import { NO_CHANGES_REASON, EMPTY_FORM_REASON } from "../../../components/form/save-block-reasons";
import { sendDelayLabels, type SendDelay } from "../send-delay";
import { confirmChanges } from "../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../components/UI/changes-confirmation/describe-changes";
import { useUnsavedChanges } from "../../../components/UI/unsaved-changes/useUnsavedChanges";

type Props = {
  parcours: FollowUpFormParcours;
  defaultValues: FollowUpFormValues;
  submitLabel: string;
  isSaving: boolean;
  /** Permission requise pour enregistrer : création ou modification. */
  permission: "write" | "update";
  onSubmit: (payload: FollowUpFormPayload) => void;
};

const FollowUpFormEditor = ({
  parcours,
  defaultValues,
  submitLabel,
  isSaving,
  permission,
  onSubmit,
}: Props) => {
  const formId = useId();
  const form = useForm<FollowUpFormValues>({
    resolver: zodResolver(followUpFormSchema),
    defaultValues,
  });
  const hasChanges = useHasFormChanges(form.control);
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "questions",
  });

  const listChanges = (values: FollowUpFormValues) => {
    const changes = describeChanges(
      form.formState.defaultValues,
      values,
      {
        sendDelay: {
          label: "Délai d'envoi",
          format: (value) => sendDelayLabels[value as SendDelay],
        },
        questions: "Questions",
      },
    );
    return changes;
  };
  useUnsavedChanges(() =>
    permission === "update" ? listChanges(form.getValues()) : [],
  );

  return (
    <FormProvider {...form}>
      <ModifiedFieldsProvider control={form.control} enabled={permission === "update"}>
      <form
        id={formId}
        className="flex flex-col gap-4"
        noValidate
        onSubmit={form.handleSubmit(async (values) => {
          if (isSaving) return;
          if (permission === "update") {
            const changes = listChanges(values);
            if (!(await confirmChanges(changes))) return;
          }
          onSubmit(toPayload(values));
        })}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <div>
              <dt className="text-base-content/60">Formation</dt>
              <dd className="font-bold first-letter:uppercase">{parcours.formation.title}</dd>
            </div>
            <div>
              <dt className="text-base-content/60">Parcours</dt>
              <dd className="font-bold first-letter:uppercase">{parcours.title}</dd>
            </div>
          </dl>
          <SendDelayField endDate={parcours.endDate} />
        </div>
        {fields.map((field, index) => (
          <QuestionFields
            key={field.id}
            index={index}
            isLast={index === fields.length - 1}
            onRemove={fields.length > 1 ? () => remove(index) : undefined}
          />
        ))}
        <button
          type="button"
          className="btn btn-dash btn-primary self-center"
          disabled={fields.length >= followUpLimits.questions}
          onClick={() => append(emptyQuestion())}
        >
          <Plus className="size-5" aria-hidden="true" />
          Ajouter une question
        </button>
      </form>
      <FloatingBottomNavigation
        startActions={
          <Link className="btn btn-outline" to={followUpFormListPath}>
            <Undo2 className="size-4" aria-hidden="true" /> Retour
          </Link>
        }
        endActions={
          <PermissionGuard action={permission} object="parcours">
            <DisabledReason reason={hasChanges ? undefined : permission === "update" ? NO_CHANGES_REASON : EMPTY_FORM_REASON} position="left">
<button type="submit" form={formId} className="btn btn-primary" disabled={isSaving || !hasChanges}>
              {isSaving && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {submitLabel}
            </button>
</DisabledReason>
          </PermissionGuard>
        }
      />
      </ModifiedFieldsProvider>
    </FormProvider>
  );
};

export default FollowUpFormEditor;
