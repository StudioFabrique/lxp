import { body, param } from "express-validator";
import {
  followUpLimits,
  followUpQuestionTypes,
  followUpSendDelays,
} from "../../../config/follow-up-form.ts";
import { checkValidatorResult } from "../../../middleware/validators.ts";

const isId = (name: string) =>
  param(name).isInt({ min: 1 }).withMessage("Identifiant invalide.");

const isText = (value: unknown, max: number) =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  value.trim().length <= max;

const areValidChoices = (value: unknown) => {
  if (!Array.isArray(value)) return false;
  if (
    value.length < followUpLimits.minChoices ||
    value.length > followUpLimits.maxChoices ||
    !value.every((choice) => isText(choice, followUpLimits.choice))
  ) {
    return false;
  }
  const normalized = value.map((choice: string) => choice.trim().toLowerCase());
  return new Set(normalized).size === normalized.length;
};

const questionsValidator = [
  body("sendDelay")
    .optional()
    .isIn(followUpSendDelays)
    .withMessage("Délai d'envoi invalide."),
  body("questions")
    .isArray({ min: 1, max: followUpLimits.questions })
    .withMessage("Au moins une question est requise."),
  body("questions.*")
    .custom((question) => {
      if (typeof question !== "object" || question === null) return false;
      const { label, type, choices } = question as Record<string, unknown>;
      return (
        isText(label, followUpLimits.label) &&
        followUpQuestionTypes.some((allowed) => allowed === type) &&
        (type !== "choice" || areValidChoices(choices))
      );
    })
    .withMessage("Question invalide."),
];

export const formIdValidator = [isId("formId"), checkValidatorResult];
export const parcoursIdValidator = [isId("parcoursId"), checkValidatorResult];

export const postFollowUpFormValidator = [
  body("parcoursId")
    .isInt({ min: 1 })
    .withMessage("Le parcours est obligatoire."),
  ...questionsValidator,
  checkValidatorResult,
];

export const putFollowUpFormValidator = [
  isId("formId"),
  ...questionsValidator,
  checkValidatorResult,
];

export const postAnswersValidator = [
  isId("formId"),
  body("answers")
    .isArray({ min: 1, max: followUpLimits.questions })
    .withMessage("Les réponses sont obligatoires."),
  body("answers.*")
    .custom((answer) => {
      if (typeof answer !== "object" || answer === null) return false;
      const { questionId, value } = answer as Record<string, unknown>;
      return (
        Number.isInteger(questionId) && isText(value, followUpLimits.answer)
      );
    })
    .withMessage("Réponse invalide."),
  checkValidatorResult,
];
