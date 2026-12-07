import { type NextFunction, type Response } from "express";
import getPendingFollowUpForms from "../../models/follow-up-form/get-pending-follow-up-forms.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import followUpFormError from "./follow-up-form-error.ts";

export default async function httpGetPendingFollowUpForms(
  req: CustomRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    next({ statusCode: 200, data: await getPendingFollowUpForms(req.auth!.userId) });
  } catch (error) {
    next(followUpFormError(error));
  }
}
