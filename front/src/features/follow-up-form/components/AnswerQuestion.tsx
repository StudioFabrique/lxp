import { useId } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { cn } from "../../../utils/cn";
import { formatNumber } from "../../../utils/helpers/format-number";
import {
  ANSWER_MAX_LENGTH,
  SCALE_NOTES,
  type FollowUpAnswersValues,
} from "../follow-up-answer.schema";
import type { FollowUpQuestion } from "../follow-up-form.types";
import AnswerChoice from "./AnswerChoice";

type Props = {
  index: number;
  question: FollowUpQuestion;
};

const AnswerQuestion = ({ index, question }: Props) => {
  const id = useId();
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<FollowUpAnswersValues>();
  const selected = useWatch({ control, name: `answers.${index}.value` });
  const field = register(`answers.${index}.value`);
  const error = errors.answers?.[index]?.value;

  return (
    <fieldset
      className="flex flex-col gap-3 border-b border-base-300 pb-6"
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <legend id={`${id}-label`} className="mb-3 text-lg font-bold">
        {formatNumber(index + 1)}. {question.label} *
      </legend>
      {question.type === "free" && (
        <textarea
          {...field}
          rows={3}
          maxLength={ANSWER_MAX_LENGTH}
          className={cn(
            "textarea field-sizing-content w-full resize-none",
            error && "textarea-error",
          )}
          aria-labelledby={`${id}-label`}
          aria-invalid={Boolean(error)}
          placeholder="Saisissez votre réponse"
        />
      )}
      {question.type === "choice" && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {question.choices.map((choice) => (
            <AnswerChoice
              key={choice}
              field={field}
              value={choice}
              label={choice}
              isSelected={selected === choice}
              className="justify-start text-left"
            />
          ))}
        </div>
      )}
      {question.type === "scale" && (
        <div className="flex flex-wrap gap-2">
          {SCALE_NOTES.map((note) => (
            <AnswerChoice
              key={note}
              field={field}
              value={String(note)}
              label={formatNumber(note)}
              isSelected={selected === String(note)}
              className="btn-square"
            />
          ))}
        </div>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-error">
          {error.message}
        </p>
      )}
    </fieldset>
  );
};

export default AnswerQuestion;
