import { History } from "lucide-react";
import { useContext } from "react";
import { formatChangeValue } from "../UI/changes-confirmation/describe-changes";
import { cn } from "../../utils/cn";
import { ModifiedFieldsContext } from "./modified-fields-context";

type Props = {
  /** Champ(s) du formulaire : l'indicateur apparaît dès que l'un d'eux est modifié. */
  name?: string | string[];
  /** Pour une valeur suivie hors du formulaire (fichier, état local). */
  when?: boolean;
  /** Ancienne valeur d'une donnée suivie hors du formulaire. */
  previous?: unknown;
  /** Traduit une ancienne valeur illisible telle quelle (identifiant, code). */
  format?: (value: unknown) => string | undefined;
  className?: string;
};

/**
 * Pastille « Modifié » à droite d'un libellé ; l'ancienne valeur s'affiche au
 * survol quand elle se résume en texte.
 */
export default function ModifiedIndicator({
  name,
  when,
  previous,
  format = formatChangeValue,
  className,
}: Readonly<Props>) {
  const getChange = useContext(ModifiedFieldsContext);
  const names = name === undefined ? [] : [name].flat();
  const change = names.map(getChange).find((item) => item.isModified);
  if (!(when ?? change !== undefined)) return null;

  const saved = change ? change.saved : previous;
  const hasSaved = change !== undefined || previous !== undefined;
  const text = hasSaved ? format(saved) : undefined;
  const tip = text ? `Ancienne valeur : ${text}` : "Valeur modifiée";

  return (
    <span
      className={cn(
        "tooltip tooltip-top ml-2 inline-flex align-middle",
        className,
      )}
      data-tip={tip}
      data-modified-indicator
    >
      <span className="badge badge-soft badge-primary badge-sm gap-1 font-medium">
        <History className="size-3" aria-hidden="true" />
        Modifié
      </span>
      <span className="sr-only">{tip}</span>
    </span>
  );
}
