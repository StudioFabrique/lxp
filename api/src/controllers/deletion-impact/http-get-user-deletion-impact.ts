import { type NextFunction, type Response } from "express";
import getUserDeletionImpact from "../../models/deletion-impact/get-user-deletion-impact.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import { serverIssue } from "../../utils/constantes.ts";
import { logger } from "../../utils/logs/logger.ts";

export default async function httpGetUserDeletionImpact(
  req: CustomRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    res.status(200).json(await getUserDeletionImpact(String(req.params.id)));
  } catch (error: any) {
    if (!error.statusCode) logger.error(error);
    next({
      statusCode: error.statusCode ?? 500,
      message: error.statusCode ? error.message : serverIssue,
    });
  }
}
