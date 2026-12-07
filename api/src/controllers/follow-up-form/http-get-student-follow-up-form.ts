import { type NextFunction, type Response } from "express";
import getStudentFollowUpForm from "../../models/follow-up-form/get-student-follow-up-form.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import followUpFormError from "./follow-up-form-error.ts";

export default async function httpGetStudentFollowUpForm(
  req: CustomRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    const data = await getStudentFollowUpForm(
      req.auth!.userId,
      Number(req.params.formId),
    );
    next({ statusCode: 200, data });
  } catch (error) {
    next(followUpFormError(error));
  }
}
