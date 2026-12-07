import { type NextFunction, type Response } from "express";
import findFollowUpForms from "../../models/follow-up-form/find-follow-up-forms.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import followUpFormError from "./follow-up-form-error.ts";

export default async function httpGetFollowUpForms(
  _req: CustomRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    next({ statusCode: 200, data: await findFollowUpForms() });
  } catch (error) {
    next(followUpFormError(error));
  }
}
