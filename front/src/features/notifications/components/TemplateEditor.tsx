import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FormProvider, useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { useRef } from "react";
import { useNavigate } from "react-router";
import { showFormErrors } from "../../../components/form/form-errors";
import FormInput from "../../../components/form/FormInput";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { useFillRemainingHeight } from "../../../hooks/useFillRemainingHeight";
import { notificationApi, notificationKeys } from "../api/notification.api";
import { allVariables } from "../notification-variables";
import { templateListPath } from "../notification.paths";
import { templateSchema, type TemplateFormValues } from "../notification.schema";
import type { NotificationTemplate } from "../notification.types";
import ContentFields from "./ContentFields";

const TemplateEditor = ({ template }: { template?: NotificationTemplate }) => {
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);
  useFillRemainingHeight(formRef);
  const queryClient = useQueryClient();
  const form = useForm<TemplateFormValues>({
    resolver: zodResolver(templateSchema),
    defaultValues: {
      name: template?.name ?? "",
      subject: template?.subject ?? "",
      body: template?.body ?? "",
    },
  });
  const saving = useMutation({
    mutationFn: (values: TemplateFormValues) =>
      template
        ? notificationApi.updateTemplate(template.id, values)
        : notificationApi.createTemplate(values),
    onSuccess: async () => {
      toast.success("Modèle enregistré.");
      await queryClient.invalidateQueries({ queryKey: notificationKeys.templates() });
      await navigate(templateListPath);
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Le modèle n'a pas pu être enregistré.")),
  });

  return (
    <FormProvider {...form}>
      <form
        ref={formRef}
        className="card bg-base-100 shadow-sm"
        onSubmit={(event) =>
          void form.handleSubmit((values) => saving.mutate(values), showFormErrors)(event)
        }
        noValidate
      >
        <div className="card-body flex-1 gap-4">
          <FormInput
            label="Nom du modèle"
            name="name"
            register={form.register}
            error={form.formState.errors.name}
          />
          <ContentFields variables={allVariables} />
          <p className="text-xs text-base-content/70">
            Les variables de groupe ne sont remplies que lors d'un envoi à un groupe.
          </p>
          <div className="card-actions justify-end">
            <button type="submit" className="btn btn-primary" disabled={saving.isPending}>
              {saving.isPending && <span className="loading loading-spinner loading-sm" />}
              Enregistrer le modèle
            </button>
          </div>
        </div>
      </form>
    </FormProvider>
  );
};

export default TemplateEditor;
