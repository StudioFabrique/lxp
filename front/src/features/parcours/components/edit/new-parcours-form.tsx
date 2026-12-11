import { FC, useEffect, useRef } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { newParcoursSchema } from "../../parcours.schema";
import { showFormErrors } from "../../../../components/form/form-errors";
import FormationCardPicker, {
  type FormationChoice,
} from "../create/FormationCardPicker";
import { cn } from "../../../../utils/cn";
import DisabledReason from "../../../../components/UI/disabled-reason";

type Props = {
  formations: FormationChoice[];
  initialFormationId?: number;
  onSubmit: ({
    title,
    formationId,
  }: {
    title: string;
    formationId: number;
  }) => void;
};

const NewParcoursForm: FC<Props> = ({
  formations,
  initialFormationId,
  onSubmit,
}) => {
  const form = useForm({
    resolver: zodResolver(newParcoursSchema),
    defaultValues: { title: "", formationId: initialFormationId ?? 0 },
    mode: "onChange",
  });
  const formationId = form.watch("formationId");
  const titleInputRef = useRef<HTMLInputElement>(null);
  const firstFormationId = formations[0]?.id;

  // La première formation est proposée d'office, dès que la liste est chargée.
  useEffect(() => {
    if (!form.getValues("formationId") && firstFormationId) {
      form.setValue("formationId", firstFormationId, { shouldValidate: true });
    }
  }, [firstFormationId, form]);

  useEffect(() => {
    if (formationId) titleInputRef.current?.focus({ preventScroll: true });
  }, [formationId]);

  /**
   * sélectionne la formation
   * @param id number
   */
  const handleFormation = (id: number) => {
    form.setValue("formationId", id, {
      shouldDirty: true,
      shouldValidate: true,
    });
    // Rechoisir la même formation ne relance pas l'effet de focus.
    titleInputRef.current?.focus({ preventScroll: true });
  };

  /**
   * définit le style du champ formulaire en fonction de sa validité
   * @param hasError boolean
   * @returns string
   */
  const setInputStyle = (hasError: boolean) => {
    return cn(
      "input input-sm input-bordered focus:outline-none w-full",
      hasError && "input-error text-error",
    );
  };

  /**
   * soumission du formulaire s'il est valide, affichage d'un message d'erreur dans le cas contraire
   * @param event FormEvent
   */
  const handleSubmit = form.handleSubmit(onSubmit, showFormErrors);

  return (
    <>
      <div className="font-bold">
        <FormationCardPicker
          formations={formations}
          selectedId={formationId}
          onSelect={handleFormation}
        />
      </div>
      <form
        className="w-full flex flex-col gap-y-8 pt-8"
        onSubmit={handleSubmit}
      >
        <div className="flex flex-col gap-y-4">
          <label className="font-bold" htmlFor="title">
            Donner un nom au parcours *
          </label>
          <input
            aria-invalid={Boolean(form.formState.errors.title)}
            ref={(element) => {
              form.register("title").ref(element);
              titleInputRef.current = element;
            }}
            className={setInputStyle(
              Boolean(form.formState.errors.title),
            )}
            id="title"
            onChange={form.register("title").onChange}
            onBlur={form.register("title").onBlur}
            name="title"
            placeholder={`Exemple: CDA - Promotion ${new Date().getFullYear()}`}
          />
        </div>
        <div className="w-full flex justify-end">
          <DisabledReason
            reason={
              form.formState.isValid
                ? undefined
                : "Renseignez le nom du parcours"
            }
            position="left"
          >
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!form.formState.isValid}
            >
              Créer
            </button>
          </DisabledReason>
        </div>
      </form>
    </>
  );
};

export default NewParcoursForm;
