import { type Response } from "express";
import { serverIssue } from "../../utils/constantes.ts";
import getUnusedTags from "../../models/tag/get-unused-tags.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import { logger } from "../../utils/logs/logger.ts";

export default async function httpGetUnusedTags(
  req: CustomRequest,
  res: Response,
) {
  try {
    const tags = await getUnusedTags({
      userId: req.auth!.userId,
      isAdmin: (req.auth!.userRoles[0]?.rank ?? 4) <= 1,
    });
    return res.status(200).json(tags);
  } catch (error) {
    logger.error("Lecture des tags inutilisés impossible :", error);
    return res.status(500).json({ message: serverIssue });
  }
}
