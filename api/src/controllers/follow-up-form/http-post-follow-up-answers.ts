import { type NextFunction, type Response } from "express";
import type { FollowUpAnswerInput } from "../../config/follow-up-form.ts";
import answerFollowUpForm from "../../models/follow-up-form/answer-follow-up-form.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import followUpFormError from "./follow-up-form-error.ts";

export default async function httpPostFollowUpAnswers(
  req: CustomRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    const answers = (req.body.answers as FollowUpAnswerInput[]).map(
      ({ questionId, value }) => ({ questionId: Number(questionId), value }),
    );
    await answerFollowUpForm(req.auth!.userId, Number(req.params.formId), answers);
    next({ statusCode: 201, data: { success: true } });
  } catch (error) {
    next(followUpFormError(error));
  }
}
