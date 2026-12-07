import { type NextFunction, type Response } from "express";
import getFollowUpResponses from "../../models/follow-up-form/get-follow-up-responses.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import followUpFormError from "./follow-up-form-error.ts";

export default async function httpGetFollowUpResponses(
  req: CustomRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    const data = await getFollowUpResponses(Number(req.params.formId));
    next({ statusCode: 200, data });
  } catch (error) {
    next(followUpFormError(error));
  }
}
