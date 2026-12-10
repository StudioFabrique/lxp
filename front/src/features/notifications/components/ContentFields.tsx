import { useId, useRef, type ReactNode } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { cn } from "../../../utils/cn";
import { countVariableUses, formatVariable, notificationVariables, type NotificationVariable } from "../notification-variables";
import { notificationLimits } from "../notification.schema";
import type { NotificationAlignment } from "../notification.types";
import AlignmentButtons from "./AlignmentButtons";
import VariableButtons from "./VariableButtons";
import ModifiedIndicator from "../../../components/form/ModifiedIndicator";

type ContentValues = { subject: string; body: string; align?: NotificationAlignment };

const alignmentClassNames: Record<NotificationAlignment, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

type Props = {
  variables: readonly NotificationVariable[];
  multipleRecipients?: boolean;
  /** Propose l'alignement du texte (champ `align` du formulaire) : réservé aux messages, pas aux modèles. */
  alignable?: boolean;
  /** Actions placées au-dessus du champ « Objet », à droite. */
  actions?: ReactNode;
};

/** Objet et message, partagés par l'envoi et les modèles. */
const ContentFields = ({ variables, multipleRecipients, alignable = false, actions }: Props) => {
  const id = useId();
  const {
    register,
    control,
    getValues,
    setValue,
    formState: { errors, isSubmitted },
  } = useFormContext<ContentValues>();
  const [subjectText, bodyText, alignment = "left"] = useWatch({
    control,
    name: ["subject", "body", "align"],
  });
  const uses = Object.fromEntries(
    notificationVariables.map(({ name }) => [name, countVariableUses([subjectText, bodyText], name)]),
  );
  const subject = register("subject");
  const body = register("body");
  const subjectRef = useRef<HTMLInputElement | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  // Une variable s'insère dans le dernier champ utilisé, le message par défaut.
  const target = useRef<"subject" | "body">("body");

  const insertVariable = (name: NotificationVariable) => {
    const field = target.current;
    const element = field === "subject" ? subjectRef.current : bodyRef.current;
    if (!element) return;
    const value = getValues(field);
    const start = element.selectionStart ?? value.length;
    const end = element.selectionEnd ?? start;
    const variable = formatVariable(name);
    setValue(field, value.slice(0, start) + variable + value.slice(end), {
      shouldDirty: true,
      shouldValidate: isSubmitted,
    });
    element.focus();
    element.setSelectionRange(start + variable.length, start + variable.length);
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <label htmlFor={`${id}-subject`} className="text-sm font-bold">
            Objet *<ModifiedIndicator name="subject" />
          </label>
          {actions && <div className="ml-auto flex flex-wrap justify-end gap-2">{actions}</div>}
        </div>
        <input
          {...subject}
          ref={(element) => {
            subject.ref(element);
            subjectRef.current = element;
          }}
          id={`${id}-subject`}
          type="text"
          maxLength={notificationLimits.subject}
          className={cn("input input-bordered w-full", errors.subject && "input-error")}
          onFocus={() => {
            target.current = "subject";
          }}
          aria-invalid={Boolean(errors.subject)}
          aria-describedby={`${id}-subject-error`}
        />
        <p id={`${id}-subject-error`} role={errors.subject ? "alert" : undefined} className="min-h-4 grow-0 text-xs text-error">
          {errors.subject?.message}
        </p>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={`${id}-body`} className="text-sm font-bold">
            Message *<ModifiedIndicator name={["body", "align"]} />
          </label>
          {alignable && (
            <AlignmentButtons
              value={alignment}
              onChange={(value) => setValue("align", value, { shouldDirty: true })}
            />
          )}
        </div>
        <textarea
          {...body}
          ref={(element) => {
            body.ref(element);
            bodyRef.current = element;
          }}
          id={`${id}-body`}
          maxLength={notificationLimits.body}
          // Prend la hauteur restante de la page ; au-delà, le texte défile dans le champ.
          // Les `<p>` d'erreur voisins ont `grow-0` : daisyUI donne `flex-grow: 1` aux `p` d'un `card-body`.
          className={cn(
            "textarea textarea-bordered min-h-48 w-full flex-1 resize-none overflow-y-auto",
            alignable && alignmentClassNames[alignment],
            errors.body && "textarea-error",
          )}
          onFocus={() => {
            target.current = "body";
          }}
          aria-invalid={Boolean(errors.body)}
          aria-describedby={`${id}-body-error`}
        />
        <p id={`${id}-body-error`} role={errors.body ? "alert" : undefined} className="min-h-4 grow-0 text-xs text-error">
          {errors.body?.message}
        </p>
      </div>
      <VariableButtons variables={variables} multipleRecipients={multipleRecipients} uses={uses} onInsert={insertVariable} />
    </>
  );
};

export default ContentFields;
