import { z } from "zod";
import type {
  FollowUpFormPayload,
  FollowUpQuestion,
} from "./follow-up-form.types";
import { sendDelays, type SendDelay } from "./send-delay";

// Mêmes bornes que `api/src/config/follow-up-form.ts`.
export const followUpLimits = {
  questions: 50,
  label: 500,
  minChoices: 2,
  maxChoices: 10,
  choice: 200,
} as const;

export const questionTypes = ["free", "choice", "scale"] as const;
export type FollowUpQuestionType = (typeof questionTypes)[number];

export const questionTypeLabels: Record<FollowUpQuestionType, string> = {
  free: "Réponse libre",
  choice: "QCM",
  scale: "Échelle de 1 à 10",
};

const questionSchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(1, "Renseignez la question.")
      .max(followUpLimits.label, "La question est trop longue."),
    type: z.enum(questionTypes),
    choices: z.array(z.object({ value: z.string() })),
  })
  // Les choix ne sont contrôlés que pour un QCM : ceux d'un autre type sont ignorés.
  .superRefine(({ type, choices }, context) => {
    if (type !== "choice") return;
    const seen = new Set<string>();
    choices.forEach((choice, index) => {
      const value = choice.value.trim();
      const key = value.toLowerCase();
      const message = !value
        ? "Renseignez ce choix ou supprimez-le."
        : value.length > followUpLimits.choice
          ? "Ce choix est trop long."
          : seen.has(key)
            ? "Ce choix est déjà proposé."
            : undefined;
      seen.add(key);
      if (message) {
        context.addIssue({ code: "custom", message, path: ["choices", index, "value"] });
      }
    });
  });

export const followUpFormSchema = z.object({
  sendDelay: z.enum(sendDelays),
  questions: z.array(questionSchema).min(1).max(followUpLimits.questions),
});

export type FollowUpFormValues = z.infer<typeof followUpFormSchema>;

const emptyChoices = () =>
  Array.from({ length: followUpLimits.minChoices }, () => ({ value: "" }));

export const emptyQuestion = (): FollowUpFormValues["questions"][number] => ({
  label: "",
  type: "free",
  choices: emptyChoices(),
});

export const toFormValues = (
  questions?: FollowUpQuestion[],
  sendDelay: SendDelay = "immediate",
): FollowUpFormValues => ({
  sendDelay,
  questions: questions?.length
    ? questions.map(({ label, type, choices }) => ({
        label,
        type,
        choices: choices.length ? choices.map((value) => ({ value })) : emptyChoices(),
      }))
    : [emptyQuestion()],
});

export const toPayload = ({
  sendDelay,
  questions,
}: FollowUpFormValues): FollowUpFormPayload => ({
  sendDelay,
  questions: questions.map(({ label, type, choices }) => ({
    label,
    type,
    choices: type === "choice" ? choices.map((choice) => choice.value.trim()) : [],
  })),
});
