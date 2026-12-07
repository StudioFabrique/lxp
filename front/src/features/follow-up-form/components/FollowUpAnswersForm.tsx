import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Send } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";
import {
  followUpAnswersSchema,
  type FollowUpAnswersValues,
} from "../follow-up-answer.schema";
import type { FollowUpQuestion } from "../follow-up-form.types";
import AnswerQuestion from "./AnswerQuestion";

type Props = {
  questions: FollowUpQuestion[];
  isSending: boolean;
  onSubmit: (answers: FollowUpAnswersValues["answers"]) => void;
};

const FollowUpAnswersForm = ({ questions, isSending, onSubmit }: Props) => {
  const form = useForm<FollowUpAnswersValues>({
    resolver: zodResolver(followUpAnswersSchema),
    defaultValues: {
      answers: questions.map((question) => ({ questionId: question.id, value: "" })),
    },
  });

  return (
    <FormProvider {...form}>
      <form
        className="flex flex-col gap-6"
        noValidate
        onSubmit={form.handleSubmit(({ answers }) => {
          if (!isSending) onSubmit(answers);
        })}
      >
        {questions.map((question, index) => (
          <AnswerQuestion key={question.id} index={index} question={question} />
        ))}
        <button type="submit" className="btn btn-primary self-end" disabled={isSending}>
          {isSending ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-4" aria-hidden="true" />
          )}
          Envoyer mes réponses
        </button>
      </form>
    </FormProvider>
  );
};

export default FollowUpAnswersForm;
