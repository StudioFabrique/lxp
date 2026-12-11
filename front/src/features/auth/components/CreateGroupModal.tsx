import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { groupApi } from "../../group/api/group.api";
import {
  onboardingGroupSchema,
  type OnboardingGroupValues,
} from "../../group/group.schema";
import { useFormField } from "../../../components/form/useFormField";
import TeacherGroupFields from "./TeacherGroupFields";
import OnboardingGroupModal from "./OnboardingGroupModal";
import DisabledReason from "../../../components/UI/disabled-reason";

export function CreateGroupModal({ onClose }: Readonly<{ onClose: () => void }>) {
  const form = useForm({
    resolver: zodResolver(onboardingGroupSchema),
    defaultValues: { name: "", parcoursId: 0, users: {} },
  });
  const [name, setName] = useFormField(form, "name");
  const [parcoursId, setParcoursId] = useFormField(form, "parcoursId");
  const [selected, setSelected] = useFormField(form, "users");
  const { errors } = form.formState;
  const validationError = errors.name?.message ?? errors.parcoursId?.message;
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (values: OnboardingGroupValues) => {
      const formData = new FormData();
      formData.append(
        "data",
        JSON.stringify({
          group: { name: values.name, desc: "" },
          parcoursId: values.parcoursId,
          users: Object.entries(values.users).map(([_id, isActive]) => ({
            _id,
            isActive,
          })),
        }),
      );
      await groupApi.mutations.create(formData);
    },
    onSuccess: () => {
      void client.invalidateQueries({
        queryKey: ["onboarding-student-groups"],
      });
      void client.invalidateQueries({ queryKey: ["/group/student"] });
      toast.success("Groupe créé.");
      onClose();
    },
  });
  const close = () => {
    if (!mutation.isPending) onClose();
  };

  return (
    <OnboardingGroupModal title="Créer un nouveau groupe" onClose={close}>
      <form
        className="flex min-h-0 flex-col gap-5"
        noValidate
        onSubmit={(event) => {
          // La modale peut être ouverte depuis un autre formulaire.
          event.stopPropagation();
          void form.handleSubmit((values) => {
            if (!mutation.isPending) mutation.mutate(values);
          })(event);
        }}
      >
        <fieldset
          disabled={mutation.isPending}
          className="-mx-2 min-h-0 min-w-0 overflow-x-hidden overflow-y-auto p-2"
        >
          <TeacherGroupFields
            invalidFields={Object.keys(errors)}
            name={name}
            setName={setName}
            parcoursId={parcoursId}
            setParcoursId={setParcoursId}
            selected={selected}
            setSelected={setSelected}
          />
        </fieldset>
        {validationError && (
          <p role="alert" className="text-sm text-error">
            {validationError}
          </p>
        )}
        {mutation.isError && (
          <p role="alert" className="text-sm text-error">
            Impossible de créer le groupe. Réessayez.
          </p>
        )}
        <div className="flex shrink-0 justify-end gap-3">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={mutation.isPending}
            onClick={close}
          >
            Annuler
          </button>
          <DisabledReason reason={name.trim() ? undefined : "Renseignez le nom du groupe"} position="left">
<button
            type="submit"
            className="btn btn-primary"
            disabled={mutation.isPending || !name.trim()}
          >
            {mutation.isPending ? "Création…" : "Créer le groupe"}
          </button>
</DisabledReason>
        </div>
      </form>
    </OnboardingGroupModal>
  );
}
