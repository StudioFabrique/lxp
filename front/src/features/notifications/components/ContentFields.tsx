import { useId, useRef, type ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { cn } from "../../../utils/cn";
import { formatVariable, type NotificationVariable } from "../notification-variables";
import { notificationLimits } from "../notification.schema";
import VariableButtons from "./VariableButtons";

type ContentValues = { subject: string; body: string };

type Props = {
  variables: readonly NotificationVariable[];
  /** Actions placées au-dessus du champ « Objet », à droite. */
  actions?: ReactNode;
};

/** Objet et message, partagés par l'envoi et les modèles. */
const ContentFields = ({ variables, actions }: Props) => {
  const id = useId();
  const {
    register,
    getValues,
    setValue,
    formState: { errors, isSubmitted },
  } = useFormContext<ContentValues>();
  const subject = register("subject");
  const body = register("body");
  const subjectRef = useRef<HTMLInputElement | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  // Une variable s'insère dans le dernier champ utilisé, le message par défaut.
  const target = useRef<keyof ContentValues>("body");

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
            Objet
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
        <p id={`${id}-subject-error`} role={errors.subject ? "alert" : undefined} className="min-h-4 text-xs text-error">
          {errors.subject?.message}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-body`} className="text-sm font-bold">
          Message
        </label>
        <textarea
          {...body}
          ref={(element) => {
            body.ref(element);
            bodyRef.current = element;
          }}
          id={`${id}-body`}
          rows={10}
          maxLength={notificationLimits.body}
          className={cn("textarea textarea-bordered w-full", errors.body && "textarea-error")}
          onFocus={() => {
            target.current = "body";
          }}
          aria-invalid={Boolean(errors.body)}
          aria-describedby={`${id}-body-error`}
        />
        <p id={`${id}-body-error`} role={errors.body ? "alert" : undefined} className="min-h-4 text-xs text-error">
          {errors.body?.message}
        </p>
      </div>
      <VariableButtons variables={variables} onInsert={insertVariable} />
    </>
  );
};

export default ContentFields;
