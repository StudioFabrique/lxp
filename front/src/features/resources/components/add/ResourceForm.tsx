import type { ResourceFormValues } from "../../resource.schema";
import { ChangeEvent, useState } from "react";
import { UseFormRegister, FieldErrors } from "react-hook-form";
import FormInput from "../../../../components/form/FormInput";
import FormTextarea from "../../../../components/form/FormTextarea";
import QuestionMarkTooltip from "../../../../components/UI/question-mark-tooltip/question-mark-tooltip";
import { HelpCircle, LoaderCircle } from "lucide-react";
import TagsList from "../../../../components/tags/TagsList";
import useImageUpload from "../../../../hooks/use-image-upload";
import FormUploadImage from "../../../../components/UI/form-upload-image";
import Tag from "../../../../utils/interfaces/tag";
import { cn } from "../../../../utils/cn";
import {
  partitionTagInput,
  splitTagNames,
} from "../../../tags/helpers/tag-selection";
import ModifiedIndicator from "../../../../components/form/ModifiedIndicator";
import DisabledReason from "../../../../components/UI/disabled-reason";
import { NO_CHANGES_REASON, EMPTY_FORM_REASON } from "../../../../components/form/save-block-reasons";

type Props = {
  mode: "create" | "update";
  data: {
    register: UseFormRegister<ResourceFormValues>;
    errors: FieldErrors<ResourceFormValues>;
  };
  onSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  tags: { id: number; name: string; color: string }[];
  setTags: (tags: Tag[]) => void;

  tagError: boolean;
  onTagError: (tagError: boolean) => void;
  onSetFile: (file: File | null) => void;
  showSubmitButton?: boolean;
  hasChanges?: boolean;
};

let i = 0;

export default function ResourceForm({
  mode = "create",
  data,
  onSubmit,
  isLoading,
  tags,
  setTags,
  tagError,
  onTagError,
  onSetFile,
  showSubmitButton = true,
  hasChanges = true,
}: Readonly<Props>) {
  const [inputTag, setInputTag] = useState<string>("");
  const { handleSelectedFile } = useImageUpload(5000000, onSetFile);

  const getSoftColor = () => {
    // Plage entre 40 et 180 pour chaque composante
    const min = 40,
      max = 180;
    const r = Math.floor(Math.random() * (max - min) + min);
    const g = Math.floor(Math.random() * (max - min) + min);
    const b = Math.floor(Math.random() * (max - min) + min);
    return `rgb(${r}, ${g}, ${b})`;
  };

  const style = cn("input input-sm focus:outline-none w-full", tagError && "input-error");

  const addTags = (value: string) => {
    const updatedTags = splitTagNames(value).reduce((currentTags, name) => {
      const alreadyExists = currentTags.some(
        (tag) => tag.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
      );
      if (alreadyExists) return currentTags;

      return [...currentTags, { name, color: getSoftColor(), id: i++ }];
    }, tags);

    setTags(updatedTags);
    onTagError(false);
  };

  const handleUpdateTag = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    const { committed, pending } = partitionTagInput(value);

    if (!committed) {
      setInputTag(pending);
      return;
    }

    addTags(committed);
    setInputTag(pending);
  };

  // Detecte qd la touche enter est pressée
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addTags(inputTag);
      setInputTag("");
    }
  };

  const removeTag = (id: number) => {
    setTags(tags.filter((tag) => tag.id !== id));
  };

  return (
    <>
      <form className="flex flex-col gap-y-4 mt-4" onSubmit={onSubmit}>
        <FormInput
          placeholder="Titre de la ressource"
          label="Titre *"
          name="title"
          register={data.register}
          error={data.errors.title}
        />
        <label>
          Tags
          <ModifiedIndicator name="tags" />
        </label>
        <span className="flex items-center gap-x-2 w-full">
          <input
            aria-invalid={Boolean(data.errors.tags)}
            className={style}
            type="text"
            name="tag"
            placeholder="Ajouter un tag"
            value={inputTag}
            onChange={handleUpdateTag}
            onKeyDown={handleKeyDown} // Ajouté ici
          />
          <QuestionMarkTooltip
            tooltipValue="Les tags aident à trouver du contenu par mots clés."
            tooltipPosition="left"
          >
            <HelpCircle className="w-6 h-6 text-primary" />
          </QuestionMarkTooltip>
        </span>
        <p className="text-xs text-secondary pl-1">
          Séparez plusieurs tags par une virgule, puis appuyez sur la touche
          "Entrée" pour ajouter le dernier à la liste.
        </p>
        <TagsList tagsList={tags} onRemove={removeTag} />
        <FormTextarea
          placeholder="Description de la ressource"
          label="Description"
          name="description"
          register={data.register}
          error={data.errors.description}
        />
        <div className="flex items-center">
          <FormUploadImage onSetFile={handleSelectedFile} />
          <ModifiedIndicator name="file" />
        </div>
        {showSubmitButton && (
          <div className="w-full flex justify-end">
            <DisabledReason reason={hasChanges ? undefined : mode === "update" ? NO_CHANGES_REASON : EMPTY_FORM_REASON} position="left">
<button
              disabled={isLoading || !hasChanges}
              className="btn btn-primary"
              type="submit"
            >
              {isLoading ? (
                <>
                  <LoaderCircle className="size-5 animate-spin" />
                  <p>Envoi...</p>
                </>
              ) : mode === "create" ? (
                "Ajouter la ressource"
              ) : (
                "Mettre à jour la ressource"
              )}
            </button>
</DisabledReason>
          </div>
        )}
      </form>
    </>
  );
}
