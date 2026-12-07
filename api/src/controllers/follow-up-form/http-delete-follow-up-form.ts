import { type NextFunction, type Response } from "express";
import deleteFollowUpForm from "../../models/follow-up-form/delete-follow-up-form.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import followUpFormError from "./follow-up-form-error.ts";

export default async function httpDeleteFollowUpForm(
  req: CustomRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    const id = Number(req.params.formId);
    await deleteFollowUpForm(id);
    next({ statusCode: 200, data: { id } });
  } catch (error) {
    next(followUpFormError(error));
  }
}
