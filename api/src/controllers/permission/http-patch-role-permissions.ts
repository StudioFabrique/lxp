import { type Response } from "express";
import {
  getActorRank,
  updateRolePermissions,
} from "../../models/permission/roles.ts";
import { serverIssue } from "../../utils/constantes.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import { logger } from "../../utils/logs/logger.ts";

export default async function httpPatchRolePermissions(
  req: CustomRequest,
  res: Response,
) {
  try {
    const { grant, revoke } = req.body as {
      grant: string[];
      revoke: string[];
    };
    await updateRolePermissions(
      req.params.roleId,
      grant,
      revoke,
      getActorRank(req.auth!.userRoles),
    );
    return res.status(200).json({ message: "Droits du rôle enregistrés" });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "statusCode" in error &&
      typeof error.statusCode === "number" &&
      "message" in error
    ) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    logger.error(error);
    return res.status(500).json({ message: serverIssue });
  }
}
