import { type NextFunction, type Response } from "express";
import updateFollowUpForm from "../../models/follow-up-form/update-follow-up-form.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import followUpFormError from "./follow-up-form-error.ts";
import toQuestionInputs from "./to-question-inputs.ts";

export default async function httpPutFollowUpForm(
  req: CustomRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    const id = Number(req.params.formId);
    await updateFollowUpForm(
      id,
      toQuestionInputs(req.body.questions),
      req.body.sendDelay,
    );
    next({ statusCode: 200, data: { id } });
  } catch (error) {
    next(followUpFormError(error));
  }
}
