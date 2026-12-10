import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import { UseFormRegister, FieldErrors } from "react-hook-form";
import ImageFileUpload, {
  type TemporaryImage,
} from "../../../../../components/UI/image-file-upload/image-file-upload";
import { headerImageMaxSize } from "../../../../../config/images-sizes";
import ModuleFields from "./ModuleFields";
import FormNumberInput from "../../../../../components/form/FormNumberInput";
import TrophyIcon from "../../../../../components/UI/svg/trophy-icon.component";
import type Skill from "../../../../../utils/interfaces/skill";
import type { ModuleCreateFormValues } from "../../../parcours.schema";
import { cn } from "../../../../../utils/cn";
import ModifiedIndicator from "../../../../../components/form/ModifiedIndicator";
import DisabledReason from "../../../../../components/UI/disabled-reason";
import {
  NO_CHANGES_REASON,
  EMPTY_FORM_REASON,
} from "../../../../../components/form/save-block-reasons";

type ModuleFormProps = {
  mode: "create" | "edit";
  register: UseFormRegister<ModuleCreateFormValues>;
  errors: FieldErrors<ModuleCreateFormValues>;
  isSubmitting: boolean;
  hasChanges?: boolean;
  duplicatedSkills?: Skill[];
  existingImage?: string | null;
  onSetFile: (file: File | null) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  footerClassName?: string;
};

/**
 * Form component for creating or editing a module's general information.
 */
export default function ModuleForm({
  mode,
  register,
  errors,
  isSubmitting,
  hasChanges = true,
  duplicatedSkills,
  existingImage,
  onSetFile,
  onSubmit,
  onCancel,
  footerClassName,
}: Readonly<ModuleFormProps>) {
  const [temporaryImage, setTemporaryImage] = useState<TemporaryImage>({
    file: null,
    url: null,
  });

  const handleTemporaryImageChange = (image: TemporaryImage) => {
    setTemporaryImage(image);
    onSetFile(image.file);
  };

  const imageField = (
    <div className="flex w-full flex-col gap-2 sm:w-60 sm:shrink-0">
      <p className="text-sm font-bold">
        {mode === "edit"
          ? "Modifier l’image du module"
          : "Image du module (optionnel)"}
        <ModifiedIndicator
          when={mode === "edit" && temporaryImage.file !== null}
        />
      </p>
      <ImageFileUpload
        temporaryImage={temporaryImage}
        onSetTemporaryImage={handleTemporaryImageChange}
        existingImage={existingImage ?? undefined}
        maxSize={headerImageMaxSize}
        variant="image"
        compact
      >
        Téléverser une image
      </ImageFileUpload>
      <span className="text-xs text-base-content/60">
        JPG, PNG, WebP ou GIF. 1 Mo maximum.
        <p>
          {mode === "create" && !temporaryImage.file
            ? " Une image sera générée automatiquement si aucune image n’est téléversée."
            : null}
        </p>
      </span>
    </div>
  );

  return (
    <>
      <form
        id="module-form"
        className="mt-6 min-h-0 flex-1 overflow-y-auto"
        onSubmit={onSubmit}
        noValidate
      >
        <section className="mx-auto flex max-w-3xl min-w-0 flex-col gap-5">
          <header>
            <h4 className="font-semibold">Informations générales</h4>
            <p className="mt-1 text-sm text-base-content/60">
              Définissez le contenu et la durée estimée du module.
            </p>
          </header>

          <ModuleFields
            register={register}
            errors={errors}
            titleAside={imageField}
          >
            <div>
              <FormNumberInput
                label="Durée du module en heures *"
                name="duration"
                placeholder="Ex : 12"
                min={0}
                helperText="Saisissez une durée supérieure à 0. Les valeurs décimales sont acceptées."
                register={register}
                error={errors.duration}
              />
            </div>
          </ModuleFields>

          {duplicatedSkills ? (
            <div className="rounded-box border border-base-300 bg-base-200/50 p-4">
              <h4 className="text-sm font-semibold">Compétences dupliquées</h4>
              <p className="mt-1 text-xs text-base-content/55">
                Ces compétences proviennent du module source et sont affichées
                en lecture seule.
              </p>
              {duplicatedSkills.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {duplicatedSkills.map((skill, index) => (
                    <div
                      key={skill.id ?? `${skill.description}-${index}`}
                      className="tooltip tooltip-top"
                      data-tip={skill.description}
                    >
                      <div className="flex size-11 items-center justify-center rounded-lg bg-secondary/10 p-1.5">
                        {skill.badge ? (
                          <img
                            src={skill.badge}
                            alt=""
                            className="size-full object-contain"
                          />
                        ) : (
                          <span
                            className="size-6 text-primary"
                            aria-hidden="true"
                          >
                            <TrophyIcon />
                          </span>
                        )}
                        <span className="sr-only">{skill.description}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-base-content/55">
                  Aucune compétence du module source n’est disponible dans ce
                  parcours.
                </p>
              )}
            </div>
          ) : null}
        </section>
      </form>
      <footer
        className={cn(
          "relative z-10 -mx-5 mt-6 flex shrink-0 justify-end gap-3 border-t border-base-300 bg-base-100 px-5 pb-5 pt-4 sm:-mx-7 sm:px-7 sm:pb-7",
          footerClassName,
        )}
      >
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Annuler
        </button>
        <DisabledReason
          reason={
            hasChanges
              ? undefined
              : mode === "edit"
                ? NO_CHANGES_REASON
                : EMPTY_FORM_REASON
          }
        >
          <button
            type="submit"
            form="module-form"
            className="btn btn-primary min-w-44"
            disabled={isSubmitting || !hasChanges}
          >
            {isSubmitting && <LoaderCircle className="size-4 animate-spin" />}
            {isSubmitting ? "Enregistrement..." : "Enregistrer le module"}
          </button>
        </DisabledReason>
      </footer>
    </>
  );
}
