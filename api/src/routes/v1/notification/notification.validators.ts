import { body, param, query } from "express-validator";
import {
  notificationAlignments,
  notificationAudiences,
  notificationLimits,
} from "../../../config/notification.ts";
import { checkValidatorResult } from "../../../middleware/validators.ts";

const isId = (name: string) =>
  param(name).isInt({ min: 1 }).withMessage("Identifiant invalide.");

const requiredText = (name: string, max: number) =>
  body(name)
    .isString()
    .bail()
    .trim()
    .isLength({ min: 1, max })
    .withMessage("Texte absent ou trop long.");

const mongoId = /^[a-f\d]{24}$/i;

const searchValidator = query("search")
  .optional()
  .isString()
  .bail()
  .isLength({ max: notificationLimits.search });

export const recipientsValidator = [
  query("audience").isIn(["students", "teachers"]),
  searchValidator,
  checkValidatorResult,
];

export const listMessagesValidator = [
  query("page").optional().isInt({ min: 1, max: 100_000 }),
  query("limit")
    .optional()
    .isInt({ min: 1, max: notificationLimits.pageSize }),
  searchValidator,
  checkValidatorResult,
];

export const messageIdValidator = [isId("messageId"), checkValidatorResult];

const contentValidators = [
  requiredText("subject", notificationLimits.subject),
  requiredText("body", notificationLimits.body),
];

/** Facultatif : absent, le texte reste aligné à gauche. */
const alignValidator = body("align").optional().isIn(notificationAlignments);

export const postMessageValidator = [
  body("audience").isIn(notificationAudiences),
  ...contentValidators,
  alignValidator,
  body("recipientIds")
    .if(body("audience").isIn(["students", "teachers"]))
    .isArray({ min: 1, max: notificationLimits.recipients })
    .bail()
    .custom((ids: unknown[]) =>
      ids.every((id) => typeof id === "string" && mongoId.test(id)),
    ),
  body("groupId")
    .if(body("audience").equals("group"))
    .isString()
    .bail()
    .matches(mongoId),
  checkValidatorResult,
];

export const previewMessageValidator = [
  body("audience").isIn(notificationAudiences),
  ...contentValidators,
  alignValidator,
  body("recipientIds")
    .optional()
    .isArray({ max: notificationLimits.recipients })
    .bail()
    .custom((ids: unknown[]) =>
      ids.every((id) => typeof id === "string" && mongoId.test(id)),
    ),
  body("groupId")
    .if(body("audience").equals("group"))
    .isString()
    .bail()
    .matches(mongoId),
  checkValidatorResult,
];

export const templateValidator = [
  requiredText("name", notificationLimits.templateName),
  ...contentValidators,
  checkValidatorResult,
];

export const templateIdValidator = [isId("templateId"), checkValidatorResult];
