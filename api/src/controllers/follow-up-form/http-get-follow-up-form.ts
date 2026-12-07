import { type NextFunction, type Response } from "express";
import getFollowUpForm from "../../models/follow-up-form/get-follow-up-form.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import followUpFormError from "./follow-up-form-error.ts";

export default async function httpGetFollowUpForm(
  req: CustomRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    next({ statusCode: 200, data: await getFollowUpForm(Number(req.params.formId)) });
  } catch (error) {
    next(followUpFormError(error));
  }
}
