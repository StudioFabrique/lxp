import { type NextFunction, type Response } from "express";
import getParcoursStudentFollowUp from "../../models/follow-up-form/get-parcours-student-follow-up.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import followUpFormError from "./follow-up-form-error.ts";

export default async function httpGetParcoursStudentFollowUp(
  req: CustomRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    const data = await getParcoursStudentFollowUp(
      req.auth!.userId,
      Number(req.params.parcoursId),
    );
    next({ statusCode: 200, data });
  } catch (error) {
    next(followUpFormError(error));
  }
}
