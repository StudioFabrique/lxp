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
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "questions",
  });

  return (
    <FormProvider {...form}>
      <form
        id={formId}
        className="flex flex-col gap-4"
        noValidate
        onSubmit={form.handleSubmit((values) => {
          if (!isSaving) onSubmit(toPayload(values));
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
            <button type="submit" form={formId} className="btn btn-primary" disabled={isSaving}>
              {isSaving && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {submitLabel}
            </button>
          </PermissionGuard>
        }
      />
    </FormProvider>
  );
};

export default FollowUpFormEditor;
