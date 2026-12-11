import React, { ChangeEvent } from "react";
import QuestionMarkTooltip from "./question-mark-tooltip/question-mark-tooltip";
import { HelpCircle } from "lucide-react";
import { cn } from "../../utils/cn";
import ModifiedIndicator from "../form/ModifiedIndicator";

interface AddTagProps {
  tag: string;
  placeholder?: string;
  error: boolean;
  /** Signale le champ comme obligatoire (astérisque dans le libellé). */
  required?: boolean;
  onChangeValue: (event: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (event: React.FormEvent) => void;
}

export default function AddTag(props: Readonly<AddTagProps>) {
  const handleTagSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    props.onSubmit(event);
  };

  return (
    <form
      className="flex flex-col items-start w-full gap-y-2"
      onSubmit={handleTagSubmit}
    >
      <label>
        {props.required ? "Tags *" : "Tags"}
        <ModifiedIndicator name="tags" />
      </label>
      <span className="flex items-center gap-x-2 w-full">
        <input
          aria-invalid={props.error}
          className={cn("input input-sm focus:outline-none w-full", props.error && "input-error")}
          type="text"
          placeholder={props.placeholder ?? ""}
          value={props.tag}
          onChange={props.onChangeValue}
          onBlur={(event) => {
            // Un tag saisi sans « Entrée » est ajouté quand le champ perd le focus.
            if (props.tag.trim()) handleTagSubmit(event);
          }}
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
    </form>
  );
}
