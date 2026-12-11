import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { parcoursImportSchema } from "../../parcours.schema";
import { useFormField } from "../../../../components/form/useFormField";
import { showFormErrors } from "../../../../components/form/form-errors";
import { useState } from "react";
import { LoaderCircle, PlusCircle } from "lucide-react";

import Modal from "../../../../components/UI/modal/modal";
import { formatTitle } from "../../../../utils/helpers/text-helpers";
import { findDetectedFormationId } from "../../helpers/read-parcours-archive-formation";

type FormationItem = {
  id: number;
  title: string;
};

export type ImportFormationChoice = number | "create" | undefined;

type ParcoursImportPayload = {
  archive: File;
  formationId?: number;
  createFormation: boolean;
  publishCourses: boolean;
};

type Props = {
  archive: File;
  detectedFormationTitle: string;
  formations: FormationItem[];
  initialFormationChoice?: ImportFormationChoice;
  showAutomaticFormationOptionInitially?: boolean;
  isImporting: boolean;
  onCancel: () => void;
  onImport: (payload: ParcoursImportPayload) => void;
  embedded?: boolean;
};

const ParcoursImportModal = ({
  archive,
  detectedFormationTitle,
  formations,
  initialFormationChoice,
  showAutomaticFormationOptionInitially = false,
  isImporting,
  onCancel,
  onImport,
  embedded = false,
}: Props) => {
  const form = useForm({
    resolver: zodResolver(parcoursImportSchema),
    defaultValues: {
      formationChoice: initialFormationChoice,
      publishCourses: false,
    },
  });
  const [selectedChoice, setFormationChoice] = useFormField(
    form,
    "formationChoice",
  );
  // Une formation porte déjà le nom de l'archive : on propose de s'y rattacher plutôt que d'en créer un doublon.
  const existingFormationId = findDetectedFormationId(
    formations,
    detectedFormationTitle,
  );
  const resolveChoice = (choice: ImportFormationChoice) =>
    choice === "create" ? (existingFormationId ?? choice) : choice;
  const formationChoice = resolveChoice(selectedChoice);
  const [showAutomaticFormationOption, setShowAutomaticFormationOption] =
    useState(showAutomaticFormationOptionInitially);
  const [publishCourses, setPublishCourses] = useFormField(
    form,
    "publishCourses",
  );

  const handleImport = form.handleSubmit(
    ({ formationChoice: submittedChoice, publishCourses }) => {
      if (isImporting) return;
      const formationChoice = resolveChoice(submittedChoice);
      onImport({
        archive,
        formationId:
          typeof formationChoice === "number" ? formationChoice : undefined,
        createFormation: formationChoice === "create",
        publishCourses,
      });
    },
    showFormErrors,
  );

  const content = (
    <>
      <div className="mt-6 flex flex-col gap-5">
        <p className="break-all text-sm text-base-content/70">
          Archive sélectionnée : {archive.name}
        </p>

        <div>
          <div className="mb-2 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <label className="text-sm font-semibold" htmlFor="import-formation">
              Formation de destination
            </label>
            {existingFormationId === undefined ? (
              <button
                type="button"
                className="btn btn-sm btn-primary btn-soft w-full sm:w-auto"
                aria-pressed={formationChoice === "create"}
                onClick={() => {
                  setShowAutomaticFormationOption(true);
                  setFormationChoice("create");
                }}
              >
                <PlusCircle className="size-4" />
                Créer une formation
              </button>
            ) : null}
          </div>
          <select
            aria-invalid={Boolean(form.formState.errors.formationChoice)}
            id="import-formation"
            className="mb-4 select select-primary w-full min-w-0 truncate border border-neutral/50 pr-10 focus:outline-none"
            value={formationChoice ?? ""}
            onChange={(event) => {
              if (event.currentTarget.value === "create") {
                setFormationChoice("create");
                return;
              }
              const value = Number(event.currentTarget.value);
              setFormationChoice(value > 0 ? value : undefined);
            }}
          >
            <option value="">Sélectionner une formation</option>
            {showAutomaticFormationOption && existingFormationId === undefined ? (
              <option value="create">
                Créer automatiquement « {detectedFormationTitle} »
              </option>
            ) : null}
            {formations.map((formation) => (
              <option key={formation.id} value={formation.id}>
                {formation.id === existingFormationId
                  ? `Rattacher à la formation « ${formatTitle(formation.title)} »`
                  : formatTitle(formation.title)}
              </option>
            ))}
          </select>
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-base-300 p-4">
            <span>
              <span className="block text-sm font-semibold">
                Publier tous les cours
              </span>
              <span className="mt-1 block text-xs text-base-content/60">
                Les cours importés seront immédiatement publiés.
              </span>
            </span>
            <input
              type="checkbox"
              className="toggle toggle-primary"
              checked={publishCourses}
              onChange={(event) =>
                setPublishCourses(event.currentTarget.checked)
              }
            />
          </label>
          {formationChoice === "create" ? (
            <p className="mt-2 text-xs text-base-content/60">
              Le nom, les informations et les tags de la formation seront repris
              automatiquement depuis l’archive. Si le nom existe déjà, il sera
              numéroté automatiquement.
            </p>
          ) : null}
        </div>
      </div>
      {embedded ? (
        <div className="modal-action">
          <button
            type="button"
            className="btn btn-outline btn-primary"
            onClick={onCancel}
            disabled={isImporting}
          >
            Retour
          </button>
          <button
            type="button"
            className="btn btn-warning"
            onClick={handleImport}
            disabled={isImporting || formationChoice === undefined}
          >
            {isImporting ? (
              <LoaderCircle className="size-5 animate-spin" />
            ) : null}
            Importer le parcours
          </button>
        </div>
      ) : null}
    </>
  );

  if (embedded) return content;

  return (
    <Modal
      title="Importer un parcours"
      leftLabel="Annuler"
      rightLabel="Importer le parcours"
      onLeftClick={onCancel}
      onRightClick={handleImport}
      isSubmitting={isImporting}
      rightDisabled={formationChoice === undefined}
      modalBoxStyle="w-11/12 max-w-2xl"
    >
      {content}
    </Modal>
  );
};

export default ParcoursImportModal;
