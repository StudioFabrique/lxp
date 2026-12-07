import { type NextFunction, type Response } from "express";
import getParcoursFollowUpForm from "../../models/follow-up-form/get-parcours-follow-up-form.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import followUpFormError from "./follow-up-form-error.ts";

export default async function httpGetParcoursFollowUpForm(
  req: CustomRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    const data = await getParcoursFollowUpForm(Number(req.params.parcoursId));
    next({ statusCode: 200, data });
  } catch (error) {
    next(followUpFormError(error));
  }
}
