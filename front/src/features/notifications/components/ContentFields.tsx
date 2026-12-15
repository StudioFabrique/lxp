import { useId, useRef, type ReactNode } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { countVariableUses, notificationVariables, type NotificationVariable } from "../notification-variables";
import type { NotificationAlignment } from "../notification.types";
import AlignmentButtons from "./AlignmentButtons";
import VariableTextEditor, { type VariableTextEditorHandle } from "./VariableTextEditor";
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
    control,
    setValue,
    formState: { errors },
  } = useFormContext<ContentValues>();
  const [subjectText, bodyText, alignment = "left"] = useWatch({
    control,
    name: ["subject", "body", "align"],
  });
  const uses = Object.fromEntries(
    notificationVariables.map(({ name }) => [name, countVariableUses([subjectText, bodyText], name)]),
  );
  const subjectRef = useRef<VariableTextEditorHandle | null>(null);
  const bodyRef = useRef<VariableTextEditorHandle | null>(null);
  // Une variable s'insère dans le dernier champ utilisé, le message par défaut.
  const target = useRef<"subject" | "body">("body");

  const insertVariable = (name: NotificationVariable) => {
    // L'éditeur insère la pastille à la position du curseur et notifie le formulaire.
    (target.current === "body" ? bodyRef : subjectRef).current?.insertVariable(name);
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <label id={`${id}-subject-label`} className="text-sm font-bold">
            Objet *<ModifiedIndicator name="subject" />
          </label>
          {actions && <div className="ml-auto flex flex-wrap justify-end gap-2">{actions}</div>}
        </div>
        <Controller
          control={control}
          name="subject"
          render={({ field }) => (
            <VariableTextEditor
              ref={(handle) => {
                subjectRef.current = handle;
                field.ref(handle);
              }}
              id={`${id}-subject`}
              labelId={`${id}-subject-label`}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              onFocus={() => {
                target.current = "subject";
              }}
              variables={variables}
              multipleRecipients={multipleRecipients}
              singleLine
              invalid={Boolean(errors.subject)}
              describedBy={`${id}-subject-error`}
            />
          )}
        />
        <p id={`${id}-subject-error`} role={errors.subject ? "alert" : undefined} className="min-h-4 grow-0 text-xs text-error">
          {errors.subject?.message}
        </p>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <label id={`${id}-body-label`} className="text-sm font-bold">
            Message *<ModifiedIndicator name={["body", "align"]} />
          </label>
          {alignable && (
            <AlignmentButtons
              value={alignment}
              onChange={(value) => setValue("align", value, { shouldDirty: true })}
            />
          )}
        </div>
        <Controller
          control={control}
          name="body"
          render={({ field }) => (
            <VariableTextEditor
              ref={(handle) => {
                bodyRef.current = handle;
                // Permet à React Hook Form de placer le focus sur le message en cas d'erreur.
                field.ref(handle);
              }}
              id={`${id}-body`}
              labelId={`${id}-body-label`}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              onFocus={() => {
                target.current = "body";
              }}
              variables={variables}
              multipleRecipients={multipleRecipients}
              invalid={Boolean(errors.body)}
              describedBy={`${id}-body-error`}
              className={alignable ? alignmentClassNames[alignment] : undefined}
            />
          )}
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
