import { type Response } from "express";
import {
  createRole,
  getActorRank,
} from "../../models/permission/roles.ts";
import { serverIssue } from "../../utils/constantes.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";

export default async function httpPostRole(req: CustomRequest, res: Response) {
  try {
    const { label, rank, duplicateFromId } = req.body;
    const createdRole = await createRole(
      label,
      rank,
      getActorRank(req.auth!.userRoles),
      duplicateFromId,
    );
    return res.status(201).send({
      message: duplicateFromId
        ? "Rôle dupliqué avec succès"
        : "Rôle créé avec succès",
      data: { _id: String(createdRole._id) },
    });
  } catch (error: any) {
    return res
      .status(error.statusCode ?? 500)
      .json({ message: error.message ?? serverIssue });
  }
}
