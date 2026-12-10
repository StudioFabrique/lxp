import { type NextFunction, type Response } from "express";
import getDeletionImpact, {
  type DeletionImpactType,
} from "../../models/deletion-impact/get-deletion-impact.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import { serverIssue } from "../../utils/constantes.ts";
import { logger } from "../../utils/logs/logger.ts";

export default function httpGetDeletionImpact(type: DeletionImpactType) {
  return async (req: CustomRequest, res: Response, next: NextFunction) => {
    try {
      res.status(200).json(await getDeletionImpact(type, Number(req.params.id)));
    } catch (error: any) {
      if (!error.statusCode) logger.error(error);
      next({
        statusCode: error.statusCode ?? 500,
        message: error.statusCode ? error.message : serverIssue,
      });
    }
  };
}
