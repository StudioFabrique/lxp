import { Router } from "express";
import { param } from "express-validator";
import httpGetDeletionImpact from "../../../controllers/deletion-impact/http-get-deletion-impact.ts";
import checkContentAccess from "../../../middleware/check-content-access.ts";
import checkPermissions from "../../../middleware/check-permissions.ts";
import checkRoleRank from "../../../middleware/check-role-rank.ts";
import checkUserManagementScope from "../../../middleware/check-user-management-scope.ts";
import httpGetUserDeletionImpact from "../../../controllers/deletion-impact/http-get-user-deletion-impact.ts";
import { checkValidatorResult } from "../../../middleware/validators.ts";

const deletionImpactRouter = Router();

const idValidator = [
  param("id").isInt({ min: 1 }).withMessage("Identifiant invalide."),
  checkValidatorResult,
];
const staffOnly = checkRoleRank([0, 1, 2]);
const adminOnly = checkRoleRank([0, 1]);

// Contenus pédagogiques : l'équipe, dans son seul périmètre.
for (const type of ["parcours", "module", "course", "lesson"] as const) {
  deletionImpactRouter.get(
    `/${type}/:id`,
    checkPermissions(type, "read"),
    staffOnly,
    idValidator,
    checkContentAccess(type),
    httpGetDeletionImpact(type),
  );
}

// Mêmes droits que la suppression du compte, hiérarchie des rangs comprise.
deletionImpactRouter.get(
  "/user/:id",
  checkPermissions("user", "delete"),
  param("id").isMongoId().withMessage("Identifiant invalide."),
  checkValidatorResult,
  checkUserManagementScope({ location: "params", key: "id" }),
  httpGetUserDeletionImpact,
);

deletionImpactRouter.get(
  "/formation/:id",
  checkPermissions("formation", "delete"),
  adminOnly,
  idValidator,
  httpGetDeletionImpact("formation"),
);
deletionImpactRouter.get(
  "/follow-up-form/:id",
  checkPermissions("parcours", "delete"),
  adminOnly,
  idValidator,
  httpGetDeletionImpact("follow-up-form"),
);
deletionImpactRouter.get(
  "/resource/:id",
  checkPermissions("resource", "delete"),
  staffOnly,
  idValidator,
  httpGetDeletionImpact("resource"),
);

export default deletionImpactRouter;
