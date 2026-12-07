import { type NextFunction, type Response } from "express";
import createFollowUpForm from "../../models/follow-up-form/create-follow-up-form.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import followUpFormError from "./follow-up-form-error.ts";
import toQuestionInputs from "./to-question-inputs.ts";

export default async function httpPostFollowUpForm(
  req: CustomRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    const id = await createFollowUpForm(
      Number(req.body.parcoursId),
      toQuestionInputs(req.body.questions),
      req.body.sendDelay,
    );
    next({ statusCode: 201, data: { id } });
  } catch (error) {
    next(followUpFormError(error));
  }
}
