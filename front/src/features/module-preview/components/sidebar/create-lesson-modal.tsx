import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { lessonDetailsSchema } from "../../assignment.schema";
import { useFormField } from "../../../../components/form/useFormField";
import { showFormErrors } from "../../../../components/form/form-errors";
import { formatTitle } from "../../../../utils/helpers/text-helpers";
import { LoaderCircle, X } from "lucide-react";
import { createPortal } from "react-dom";
import type Tag from "../../../../utils/interfaces/tag";
import DisabledReason from "../../../../components/UI/disabled-reason";

type Props = {
  open: boolean;
  courseTitle: string;
  courseTags: Tag[];
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    description: string;
    modalite: string;
    tagId: number;
  }) => Promise<boolean>;
};

export default function CreateLessonModal({
  open,
  courseTitle,
  courseTags,
  isSaving,
  onClose,
  onSubmit,
}: Props) {
  const form = useForm({
    resolver: zodResolver(lessonDetailsSchema),
    defaultValues: {
      title: "",
      description: "",
      modalite: "distanciel",
      tagId: courseTags[0]?.id ?? 0,
    },
  });
  const [title, setTitle] = useFormField(form, "title");
  const [description, setDescription] = useFormField(form, "description");
  const [modalite, setModalite] = useFormField(form, "modalite");
  const [tagId, setTagId] = useFormField(form, "tagId");
  const selectedTagId = tagId || "";
  const firstTagId = courseTags[0]?.id ?? 0;
  const hasSelectedTag = courseTags.some((tag) => tag.id === tagId);
  useEffect(() => {
    if (!hasSelectedTag) setTagId(firstTagId);
  }, [hasSelectedTag, firstTagId, setTagId]);

  const close = () => {
    if (isSaving) return;
    setTitle("");
    setDescription("");
    setModalite("distanciel");
    setTagId(courseTags[0]?.id ?? 0);
    onClose();
  };

  if (!open) return null;

  return createPortal(
    <dialog
      className="modal modal-open z-[100]"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <form
        className="modal-box max-w-xl"
        onSubmit={form.handleSubmit(async (values) => {
          if (isSaving) return;
          if (!courseTags.some((tag) => tag.id === values.tagId)) return;
          if (await onSubmit(values)) form.reset();
        }, showFormErrors)}
      >
        <div className="flex items-start justify-between gap-4 border-b border-base-300 pb-4">
          <h3 className="font-bold text-lg">
            Ajouter une leçon dans le cours « {formatTitle(courseTitle)} »
          </h3>
          <button
            type="button"
            className="btn btn-sm btn-ghost btn-circle"
            onClick={close}
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid gap-5 py-5">
          <label className="flex flex-col gap-2">
            <span
              className="font-semibold"
            >
              Titre <span className="text-error">*</span>
            </span>
            <input
              aria-invalid={Boolean(form.formState.errors.title)}
              autoFocus
              className="input input-bordered w-full"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ex. Introduction aux composants React"
            />
          </label>
          <label className="flex flex-col gap-2">
            <span className="flex items-center gap-2 font-semibold">
              Description{" "}
              <span className="font-normal text-base-content/60">
                (optionnelle)
              </span>
            </span>
            <textarea
              aria-invalid={Boolean(form.formState.errors.description)}
              className="textarea textarea-bordered min-h-24 w-full"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Ce que l'apprenant découvrira dans cette leçon"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-2">
              <span
                className="font-semibold"
              >
                Tag <span className="text-error">*</span>
              </span>
              <select
                aria-invalid={Boolean(form.formState.errors.tagId)}
                className="select select-bordered w-full"
                value={selectedTagId}
                disabled={courseTags.length === 0}
                onChange={(event) => setTagId(+event.target.value)}
              >
                {courseTags.length === 0 && (
                  <option value="">Aucun tag associé au cours</option>
                )}
                {courseTags.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-2">
              <span className="font-semibold">Modalité *</span>
              <select
                aria-invalid={Boolean(form.formState.errors.modalite)}
                className="select select-bordered w-full"
                value={modalite}
                onChange={(event) => setModalite(event.target.value)}
              >
                <option value="distanciel">Distanciel</option>
                <option value="presentiel">Présentiel</option>
                <option value="hybride">Hybride</option>
              </select>
            </label>
          </div>
          {courseTags.length === 0 && (
            <p className="text-sm text-error">
              Ajoutez d'abord un tag au cours pour pouvoir créer une leçon.
            </p>
          )}
        </div>

        <div className="modal-action border-t border-base-300 pt-4">
          <button type="button" className="btn btn-ghost" onClick={close}>
            Annuler
          </button>
          <DisabledReason reason={!title.trim()
                ? "Renseignez le titre de la leçon"
                : !selectedTagId
                  ? "Sélectionnez un tag"
                  : undefined}>
<button
            type="submit"
            className="btn btn-primary"
            disabled={!title.trim() || !selectedTagId || isSaving}
          >
            {isSaving && <LoaderCircle className="w-4 h-4 animate-spin" />}
            {isSaving ? "Création…" : "Créer la leçon"}
          </button>
</DisabledReason>
        </div>
      </form>
      <button type="button" className="modal-backdrop" onClick={close}>
        Fermer
      </button>
    </dialog>,
    document.body,
  );
}
