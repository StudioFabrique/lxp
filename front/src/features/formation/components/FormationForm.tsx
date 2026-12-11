import { useId } from "react";
import type { FieldErrors } from "react-hook-form";
import type { FormationFormValues } from "../formation.schema";
import { LoaderCircle, Trash2 } from "lucide-react";
import AddTag from "../../../components/UI/add-tag";
import TagsList from "../../../components/tags/TagsList";
import { cn } from "../../../utils/cn";
import ModifiedIndicator from "../../../components/form/ModifiedIndicator";
import DisabledReason from "../../../components/UI/disabled-reason";
import { NO_CHANGES_REASON, EMPTY_FORM_REASON } from "../../../components/form/save-block-reasons";

type Props = {
  errors?: FieldErrors<FormationFormValues>;
  title: string;
  onTitle: (v: string) => void;
  description: string;
  onDescription: (v: string) => void;
  code: string;
  onCode: (v: string) => void;
  level: string;
  onLevel: (v: string) => void;
  tagInput: string;
  onTagInput: (v: string) => void;
  currentTags: { id: number; name: string; color: string }[];
  onTagSubmit: (e: React.FormEvent) => void;
  onRemoveTag: (id: number) => void;
  isEditing: boolean;
  hasChanges?: boolean;
  isPending: boolean;
  isDeleting?: boolean;
  deleteDisabled?: boolean;
  onSubmit: () => void;
  onDelete?: () => void;
  alternativeCreation?: React.ReactNode;
};

const LEVELS = Array.from({ length: 8 }, (_, i) => `${i + 1}`);

const FormationForm = ({
  errors = {},
  title, onTitle,
  description, onDescription,
  code, onCode,
  level, onLevel,
  tagInput, onTagInput,
  currentTags,
  onTagSubmit, onRemoveTag,
  isEditing, hasChanges = true, isPending, isDeleting = false, deleteDisabled = false,
  onSubmit, onDelete, alternativeCreation,
}: Props) => {
  const formId = useId();
  const submitButton = (
    <DisabledReason reason={hasChanges ? undefined : isEditing ? NO_CHANGES_REASON : EMPTY_FORM_REASON}>
      <button
        type="submit"
        className="btn btn-primary"
        disabled={isPending || isDeleting || !hasChanges}
        form={formId}
      >
        {isPending ? (
          <span className="flex items-center gap-x-2">
            <LoaderCircle className="size-5 animate-spin" />
            <p>Sauvegarde en cours...</p>
          </span>
        ) : (
          <span>
            {isEditing ? "Sauvegarder" : "Confirmer la création de ma nouvelle formation"}
          </span>
        )}
      </button>
    </DisabledReason>
  );

  return (
  <div className="flex flex-col gap-y-4">
    <div
      className="flex flex-col gap-y-4"
    >
      <form id={formId} className="flex flex-col gap-y-4" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
        <span className="flex flex-col gap-y-2">
          <label>Formation *<ModifiedIndicator name="title" /></label>
          <input
            aria-invalid={Boolean(errors.title)}
            className="input input-sm input-bordered focus:outline-none w-full"
            type="text"
            placeholder="Nom de la formation"
            value={title}
            onChange={(e) => onTitle(e.target.value)}
            autoComplete="off"
            disabled={isPending}
          />
        </span>
        <span className="flex flex-col gap-y-2">
          <label>Description<ModifiedIndicator name="description" /></label>
          <textarea
            aria-invalid={Boolean(errors.description)}
            className="textarea h-26 w-full p-2"
            placeholder="Description de la formation"
            value={description}
            onChange={(e) => onDescription(e.target.value)}
            autoComplete="off"
            disabled={isPending}
          />
        </span>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <span className="flex flex-col gap-y-2">
            <label>RNCP<ModifiedIndicator name="code" /></label>
            <input
              aria-invalid={Boolean(errors.code)}
              className="input input-sm input-bordered focus:outline-none w-full"
              type="text"
              placeholder="Exemple : 35357"
              value={code}
              onChange={(e) => onCode(e.target.value)}
              autoComplete="off"
              disabled={isPending}
            />
          </span>
          <span className="flex flex-col gap-y-2">
            <label>Niveau *<ModifiedIndicator name="level" /></label>
            <select
              aria-invalid={Boolean(errors.level)}
              className="select select-sm select-bordered focus:outline-none w-full"
              onChange={(e) => onLevel(e.target.value)}
              value={level}
              disabled={isPending}
            >
              <option value="" disabled>
                Sélectionnez un niveau
              </option>
              {LEVELS.map((opt) => (
                <option key={opt} value={opt}>
                  Niveau {opt}
                </option>
              ))}
            </select>
          </span>
        </div>
      </form>

      <div
        className="flex flex-col gap-y-4"
      >
        <AddTag
          error={Boolean(errors.tags)}
          required
          tag={tagInput}
          placeholder="Exemple : artisanal, technologie, industriel"
          onChangeValue={(e) =>
            onTagInput((e as React.ChangeEvent<HTMLInputElement>).target.value)
          }
          onSubmit={onTagSubmit}
        />

        <TagsList tagsList={currentTags} onRemove={onRemoveTag} />
      </div>
    </div>

    {!isEditing ? (
      <>
        {/* À la création, la validation précède l'import, qui est une voie distincte. */}
        <div className="flex justify-end">{submitButton}</div>
        {alternativeCreation}
      </>
    ) : null}

    {isEditing ? (
      <div className="w-full flex flex-wrap justify-between gap-4">
        <div>
          {onDelete ? (
            <span
              className={cn(deleteDisabled ? "tooltip tooltip-right" : undefined)}
              data-tip="Suppression impossible : des parcours sont rattachés"
            >
              <button
                type="button"
                className="btn btn-outline btn-error"
                disabled={isPending || isDeleting || deleteDisabled}
                onClick={onDelete}
              >
                {isDeleting ? (
                  <LoaderCircle className="size-5 animate-spin" />
                ) : (
                  <Trash2 className="size-4" />
                )}
                Supprimer la formation
              </button>
            </span>
          ) : null}
        </div>
        {submitButton}
      </div>
    ) : null}
  </div>
);
};

export default FormationForm;
