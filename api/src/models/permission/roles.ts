import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import Role, { type IRole } from "../../utils/interfaces/db/role.ts";
import {
  resourcesRbac,
  getPermissionsByRank,
} from "../../utils/rbac/config/ressources-rbac.ts";
import {
  addPermissionToRole,
  createOrUpdateRoleWithPermissions,
  getAllActionsPermissionsForRole,
  getAllRoles,
  getAllRolesWithSearch,
  removePermissionFromRole,
  updateRolePermissionSet,
} from "../../utils/rbac/rbac-utils.ts";

type RoleIdentifier =
  | { identifier: "role"; role: string }
  | { identifier: "_id"; _id: string };

function fail(statusCode: number, message: string): never {
  throw { statusCode, message };
}

export function getActorRank(currentRoles: Pick<IRole, "rank">[]) {
  return currentRoles[0]?.rank ?? 4;
}

export const listRoles = (actorRank: number) => getAllRoles(actorRank);
export const searchRoles = (value: string, actorRank: number) =>
  getAllRolesWithSearch(value, actorRank);
export async function listRolePermissions(role: string, actorRank: number) {
  await assertInterfaceRole({ identifier: "role", role }, actorRank);
  return getAllActionsPermissionsForRole({ identifier: "role", role });
}
const supportedPermissions = new Set(
  resourcesRbac.flatMap(({ name }) =>
    ["read", "write", "update", "delete"].map((action) => `${action}:${name}`),
  ),
);

export async function updateRolePermissions(
  roleId: string,
  grant: string[],
  revoke: string[],
  actorRank: number,
) {
  await assertInterfaceRole({ identifier: "_id", _id: roleId }, actorRank);
  if (
    ![...grant, ...revoke].every((name) => supportedPermissions.has(name))
  ) {
    fail(400, "Permission inconnue ou non disponible");
  }
  if (grant.some((name) => revoke.includes(name))) {
    fail(400, "Une permission ne peut pas être ajoutée et retirée à la fois.");
  }
  return updateRolePermissionSet(
    roleId,
    [...new Set(grant)],
    [...new Set(revoke)],
  );
}

export async function grantPermission(
  roleId: string,
  permission: string,
  actorRank: number,
) {
  await assertInterfaceRole({ identifier: "_id", _id: roleId }, actorRank);
  if (!supportedPermissions.has(permission)) {
    fail(400, "Permission inconnue ou non disponible");
  }
  return addPermissionToRole(roleId, permission);
}
export async function revokePermission(
  roleId: string,
  permission: string,
  actorRank: number,
) {
  await assertInterfaceRole({ identifier: "_id", _id: roleId }, actorRank);
  return removePermissionFromRole(roleId, permission);
}

async function assertInterfaceRole(
  identifier: RoleIdentifier,
  actorRank: number,
) {
  const role = await Role.findOne(
    identifier.identifier === "role"
      ? { role: identifier.role }
      : { _id: identifier._id },
  ).select("rank");
  if (!role || role.rank === 0) fail(404, "Le rôle demandé n'existe pas");
  if (role.rank <= actorRank) {
    fail(
      403,
      "Vous ne pouvez pas consulter ou modifier un rôle de rang égal ou supérieur au vôtre.",
    );
  }
  return role;
}

export async function getRoleResources(
  identifier: RoleIdentifier,
  actorRank: number,
) {
  const { rank } = await assertInterfaceRole(identifier, actorRank);
  const permissions = await getAllActionsPermissionsForRole(identifier);
  if (!permissions) fail(404, "aucune permissions n'a été trouvé");
  if (resourcesRbac.length === 0)
    fail(404, "aucune ressources n'a été trouvé");

  const modelPermissions = (await getPermissionsByRank(rank)).flatMap(
    ({ resource, actions }) => actions.map((action) => `${action}:${resource}`),
  );

  const data: Record<string, unknown> = {
    permissions,
    // Permissions que le rôle retrouverait après réinitialisation.
    modelPermissions,
    ressources: {
      ressources: resourcesRbac,
    },
  };
  if (identifier.identifier === "_id") {
    data.role = await Role.findById(identifier._id);
  }
  return data;
}

export async function createRole(
  label: string,
  rank: number,
  actorRank: number,
  duplicateFromId?: string,
) {
  if (rank <= actorRank) {
    fail(
      403,
      "Vous ne pouvez pas créer un rôle de rang égal ou supérieur au vôtre.",
    );
  }

  const roleToDuplicate = duplicateFromId
    ? await assertInterfaceRole(
        { identifier: "_id", _id: duplicateFromId },
        actorRank,
      )
    : null;
  if (roleToDuplicate && roleToDuplicate.rank !== rank) {
    fail(400, "Le rôle dupliqué doit conserver son modèle d'origine.");
  }

  const createdRole = await createOrUpdateRoleWithPermissions(
    // Nom technique interne, jamais affiché ni saisi.
    randomUUID(),
    label,
    rank,
    undefined,
    await getPermissionsByRank(rank),
  );
  if (!createdRole) fail(500, "Erreur lors de la création du rôle");

  if (roleToDuplicate) {
    const source = await Role.findById(roleToDuplicate._id).select(
      "permissions",
    );
    if (!source) fail(404, "Le rôle à dupliquer n'existe pas");
    await Role.findByIdAndUpdate(createdRole._id, {
      $set: { permissions: source.permissions },
    });
  }

  return createdRole;
}

export async function updateRole(
  id: string,
  label: string,
  rank: number,
  actorRank: number,
) {
  const existingRole = await Role.findById(id);
  if (existingRole?.rank === 0) fail(404, "Le rôle demandé n'existe pas");
  if (!existingRole) fail(404, "Le rôle demandé n'existe pas");
  if (existingRole.rank <= actorRank || rank <= actorRank) {
    fail(
      403,
      "Vous ne pouvez pas modifier un rôle de rang égal ou supérieur au vôtre.",
    );
  }
  // Le nom technique ne change pas après la création.
  const { role } = existingRole;
  return existingRole.rank !== rank
    ? createOrUpdateRoleWithPermissions(
        role,
        label,
        rank,
        id,
        await getPermissionsByRank(rank),
      )
    : createOrUpdateRoleWithPermissions(role, label, rank, id);
}

export async function resetRole(id: string, actorRank: number) {
  const role = await Role.findById(id);
  if (!role) fail(400, "Paramètres de requête non conformes.");
  if (role.rank === 0) fail(404, "Le rôle demandé n'existe pas");
  if (role.rank <= actorRank) {
    fail(
      403,
      "Vous ne pouvez pas modifier un rôle de rang égal ou supérieur au vôtre.",
    );
  }
  return createOrUpdateRoleWithPermissions(
    role.role,
    role.label,
    role.rank,
    id,
    await getPermissionsByRank(role.rank),
    true,
  );
}

export async function deleteRole(id: string, currentRoles: IRole[]) {
  if (currentRoles.some((role) => role._id.toString() === id))
    fail(400, "Impossible de supprimer ses propres rôle");

  const role = await Role.findById(id);
  if (!role)
    fail(404, "Le rôle demandé pour la suppression n'existe pas");
  if (role.rank <= getActorRank(currentRoles)) {
    fail(
      403,
      "Vous ne pouvez pas supprimer un rôle de rang égal ou supérieur au vôtre.",
    );
  }
  if (role.protection >= 1)
    fail(400, "Impossible de supprimer un rôle protégé");

  const rolesWithUsers = await Role.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(id) } },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "roles",
        as: "usersWithRole",
      },
    },
  ]);
  if (rolesWithUsers[0]?.usersWithRole?.length > 0)
    fail(
      400,
      "Impossible de supprimer un rôle associé à plus d'un utilisateur",
    );

  await Role.deleteOne({ _id: id });
}

export async function deleteManyRoles(ids: string[], currentRoles: IRole[]) {
  if (currentRoles.some((role) => ids.includes(role._id.toString())))
    fail(400, "Impossible de supprimer ses propres rôles");

  const higherRoles = await Role.find({
    _id: { $in: ids },
    rank: { $lte: getActorRank(currentRoles) },
  }).select("_id");
  if (higherRoles.length > 0) {
    fail(
      403,
      "Vous ne pouvez pas supprimer un rôle de rang égal ou supérieur au vôtre.",
    );
  }

  const protectedRoles = await Role.find({
    _id: { $in: ids },
    protection: { $in: [1, 2] },
  });
  if (protectedRoles.length > 0)
    fail(400, "Impossible de supprimer des rôles protégés");

  const rolesWithUsers = await Role.aggregate([
    {
      $match: {
        _id: { $in: ids.map((id) => new mongoose.Types.ObjectId(id)) },
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "roles",
        as: "usersWithRole",
      },
    },
  ]);
  if (rolesWithUsers.some((role) => role.usersWithRole?.length > 0))
    fail(400, "Impossible de supprimer un rôle associé à plus d'un utilisateur");

  await Role.deleteMany({ _id: { $in: ids } });
}
