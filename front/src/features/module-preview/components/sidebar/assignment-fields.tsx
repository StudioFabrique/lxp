import { Eye, EyeOff, FileText, Plus, Trash2 } from "lucide-react";
import type { FieldErrors } from "react-hook-form";
import AssignmentSection from "../assignment/assignment-section";
import FileInputButton from "../../../../components/form/FileInputButton";
import DatePicker from "../../../../components/UI/date-picker/date-picker";
import { cn } from "../../../../utils/cn";
import type {
  AssignmentFile,
  AssignmentFormValue,
} from "../../interfaces/assignment";
import ModifiedIndicator from "../../../../components/form/ModifiedIndicator";
import { distributeScore } from "./assignment-form.helpers";

type Props = {
  errors?: FieldErrors<AssignmentFormValue>;
  value: AssignmentFormValue;
  existingFiles?: AssignmentFile[];
  onChange: (value: AssignmentFormValue) => void;
};

export default function AssignmentFields({
  value,
  existingFiles = [],
  onChange,
  errors,
}: Readonly<Props>) {
  const visibleExistingFiles = existingFiles.filter(
    (file) => !value.removeFileIds.includes(file.id),
  );
  const criteriaTotal = value.criteria.reduce(
    (sum, criterion) => sum + criterion.weight,
    0,
  );
  const dueDate = value.dueAt.slice(0, 10);
  const dueTime = value.dueAt.slice(11, 16);

  const patch = (next: Partial<AssignmentFormValue>) =>
    onChange({ ...value, ...next });

  const addCriterion = () => {
    patch({
      criteria: distributeScore(
        [
          ...value.criteria,
          { key: `${Date.now()}-${Math.random()}`, label: "", weight: 0 },
        ],
        value.maxScore,
      ),
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <AssignmentSection
        title="Travail demandé"
        description="Ce que les apprenants doivent réaliser et remettre."
      >
        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold">
            Instructions de remise *
            <ModifiedIndicator name="assignment.instructions" />
          </span>
          <textarea
            aria-invalid={Boolean(errors?.instructions)}
            className="textarea textarea-bordered min-h-28 w-full resize-y"
            value={value.instructions}
            required
            placeholder="Précisez le travail attendu et les modalités de remise."
            onChange={(event) => patch({ instructions: event.target.value })}
          />
        </label>

        <div className="flex items-center">
          <FileInputButton
            label="Fichiers de consigne"
            onFiles={(added) => patch({ files: [...value.files, ...added] })}
          />
          <ModifiedIndicator
            name={["assignment.files", "assignment.removeFileIds"]}
          />
        </div>

        {(visibleExistingFiles.length > 0 || value.files.length > 0) && (
          <ul className="space-y-2">
            {visibleExistingFiles.map((file) => (
              <li
                key={file.id}
                className="flex items-center gap-2 rounded-lg bg-base-100 px-3 py-2 text-sm"
              >
                <FileText className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">
                  {file.originalName}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs btn-square text-error"
                  aria-label={`Retirer ${file.originalName}`}
                  onClick={() =>
                    patch({
                      removeFileIds: [...value.removeFileIds, file.id],
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
            {value.files.map((file, index) => (
              <li
                key={`${file.name}-${file.lastModified}-${index}`}
                className="flex items-center gap-2 rounded-lg bg-info/10 px-3 py-2 text-sm"
              >
                <FileText className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{file.name}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs btn-square text-error"
                  aria-label={`Retirer ${file.name}`}
                  onClick={() =>
                    patch({
                      files: value.files.filter(
                        (_item, itemIndex) => itemIndex !== index,
                      ),
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </AssignmentSection>

      <AssignmentSection
        title="Date limite"
        description="Le moment avant lequel le devoir doit être rendu."
      >
        <div className="grid grid-cols-[minmax(0,1fr)_8rem] items-end gap-3 sm:max-w-md">
          <DatePicker
            id="assignment-due-date"
            label="Date limite de remise *"
            labelAddon={<ModifiedIndicator name="assignment.dueAt" />}
            value={dueDate}
            placeholder="Choisir une date"
            clearable={false}
            onChange={(date) =>
              patch({ dueAt: `${date}T${dueTime || "17:00"}` })
            }
          />
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium">
              Heure *<ModifiedIndicator name="assignment.dueAt" />
            </span>
            <input
              aria-invalid={Boolean(errors?.dueAt)}
              type="time"
              className="input input-sm input-bordered w-full"
              value={dueTime || "17:00"}
              disabled={!dueDate}
              required
              onChange={(event) =>
                patch({ dueAt: `${dueDate}T${event.target.value}` })
              }
            />
          </label>
        </div>
      </AssignmentSection>

      <AssignmentSection
        title="Notation"
        description="La note maximale, que vous pouvez répartir entre plusieurs critères."
      >
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium">
            Note maximale *<ModifiedIndicator name="assignment.maxScore" />
          </span>
          <div className="flex items-center gap-2">
            <input
              aria-invalid={Boolean(errors?.maxScore)}
              type="number"
              min="0.5"
              max="1000"
              step="0.5"
              className="input input-sm input-bordered no-spinner w-16 text-center"
              value={value.maxScore}
              onChange={(event) => {
                const maxScore = Number(event.target.value);
                patch({
                  maxScore,
                  criteria: distributeScore(value.criteria, maxScore),
                });
              }}
            />
            <span className="text-sm">points</span>
          </div>
        </label>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-medium">
                Grille de critères (facultative)
                <ModifiedIndicator name="assignment.criteria" />
              </h4>
              <p className="text-sm text-base-content/60">
                Sans critère, vous attribuez directement une note globale.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline btn-primary"
              onClick={addCriterion}
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Ajouter un critère
            </button>
          </div>
          {value.criteria.map((criterion, index) => (
            <div
              key={criterion.key}
              className="grid grid-cols-[1fr_7rem_auto] items-center gap-2 rounded-lg border border-base-300 bg-base-100 p-2"
            >
              <input
                aria-invalid={Boolean(errors?.criteria?.[index]?.label)}
                className="input input-sm input-bordered min-w-0"
                value={criterion.label}
                placeholder="Ex. Qualité de l’argumentation"
                aria-label={`Critère ${index + 1}`}
                onChange={(event) =>
                  patch({
                    criteria: value.criteria.map((item, itemIndex) =>
                      itemIndex === index
                        ? { ...item, label: event.target.value }
                        : item,
                    ),
                  })
                }
              />
              <label className="input input-sm input-bordered flex items-center gap-1">
                <input
                  aria-invalid={Boolean(errors?.criteria?.[index]?.weight)}
                  type="number"
                  min="0.5"
                  max={value.maxScore}
                  step="0.5"
                  className="no-spinner w-full min-w-0 text-right"
                  value={criterion.weight}
                  aria-label={`Poids du critère ${index + 1}`}
                  onChange={(event) =>
                    patch({
                      criteria: value.criteria.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, weight: Number(event.target.value) }
                          : item,
                      ),
                    })
                  }
                />
                <span className="text-xs">pts</span>
              </label>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-square text-error"
                aria-label={`Supprimer le critère ${index + 1}`}
                onClick={() =>
                  patch({
                    criteria: distributeScore(
                      value.criteria.filter(
                        (_item, itemIndex) => itemIndex !== index,
                      ),
                      value.maxScore,
                    ),
                  })
                }
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}

          {value.criteria.length > 0 && (
            <div
              className={cn(
                "flex justify-end text-xs font-semibold",
                Math.abs(criteriaTotal - value.maxScore) < 0.001
                  ? "text-success"
                  : "text-error",
              )}
            >
              Total des critères : {criteriaTotal}/{value.maxScore} points
            </div>
          )}

          {value.criteria.length > 0 && (
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg bg-base-100 p-3">
              <span className="flex items-center gap-2 text-sm font-medium">
                {value.rubricVisible ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
                Rendre cette grille visible aux apprenants
                <ModifiedIndicator name="assignment.rubricVisible" />
              </span>
              <input
                type="checkbox"
                className="toggle toggle-primary toggle-sm"
                checked={value.rubricVisible}
                onChange={(event) =>
                  patch({ rubricVisible: event.target.checked })
                }
              />
            </label>
          )}
        </div>
      </AssignmentSection>
    </div>
  );
}
