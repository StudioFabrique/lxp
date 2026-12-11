import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";

import { cn } from "../../utils/cn";
import { editableTitleSchema } from "./editable-title.schema";

type InlineTitleEditorProps = {
  initialTitle: string;
  /** Nom accessible du champ. */
  label: string;
  onSave: (title: string) => void;
  /** Appelé pour un titre vide ; sans lui, le champ reste ouvert et signalé en erreur. */
  onEmpty?: () => void;
  inputClassName?: string;
};

/**
 * Renommage en place : un champ et son bouton de validation, à afficher le temps de l'édition.
 * Les clics et les touches ne remontent pas à la ligne ou à la carte qui l'entoure.
 */
export default function InlineTitleEditor({
  initialTitle,
  label,
  onSave,
  onEmpty,
  inputClassName,
}: Readonly<InlineTitleEditorProps>) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(editableTitleSchema),
    defaultValues: { title: initialTitle },
  });
  const save = handleSubmit(
    ({ title }) => onSave(title),
    () => onEmpty?.(),
  );

  return (
    <>
      <input
        {...register("title")}
        type="text"
        className={cn("input input-xs input-bordered w-full", inputClassName)}
        aria-label={label}
        aria-invalid={Boolean(errors.title)}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key !== "Enter") return;
          event.preventDefault();
          void save();
        }}
        autoFocus
      />
      <button
        type="button"
        className="btn btn-xs btn-square btn-primary"
        aria-label="Enregistrer le titre"
        onClick={(event) => {
          event.stopPropagation();
          void save();
        }}
      >
        <Check className="w-3.5 h-3.5" />
      </button>
    </>
  );
}
