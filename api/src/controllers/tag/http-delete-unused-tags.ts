import { type Response } from "express";
import { serverIssue } from "../../utils/constantes.ts";
import deleteUnusedTags from "../../models/tag/delete-unused-tags.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import { logger } from "../../utils/logs/logger.ts";

export default async function httpDeleteUnusedTags(
  req: CustomRequest,
  res: Response,
) {
  try {
    const count = await deleteUnusedTags({
      userId: req.auth!.userId,
      isAdmin: (req.auth!.userRoles[0]?.rank ?? 4) <= 1,
    });
    return res.status(200).json({ count });
  } catch (error) {
    logger.error("Suppression des tags inutilisés impossible :", error);
    return res.status(500).json({ message: serverIssue });
  }
}
