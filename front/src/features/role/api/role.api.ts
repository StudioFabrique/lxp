import apiClient from "../../../lib/axios";
import type Role from "../../../utils/interfaces/role";

export type RolePermissionsResponse = {
  permissions: string[];
  /** Permissions que le rôle retrouverait après réinitialisation. */
  modelPermissions: string[];
  ressources: {
    ressources: { name: string; description: string }[];
  };
  role: Role;
};

export type RoleCounts = {
  _id: string;
  role: string;
  label: string;
  rank: number;
  model: string;
  protection: number;
  userCount: number;
  countRead: number;
  countWrite: number;
  countUpdate: number;
  countDelete: number;
};

export type RoleFormPayload = {
  label: string;
  rank: number;
  duplicateFromId?: string;
};

const queries = {
  listRoles: async (searchValue?: string) => {
    const path = searchValue
      ? `/permission/search/role/${searchValue}`
      : "/permission/role";
    const res = await apiClient.get(path);
    return res.data.data;
  },
  getPermissions: async (id: string): Promise<RolePermissionsResponse> => {
    const res = await apiClient.get(`/permission/resources/id/${id}`);
    return res.data.data;
  },
};

const mutations = {
  deleteOne: async (id: string): Promise<void> => {
    await apiClient.delete(`/permission/role/${id}`);
  },
  deleteMany: async (ids: string[]): Promise<void> => {
    const idsQuery = ids.join(",");
    await apiClient.delete(`/permission/roles/?ids=${idsQuery}`);
  },
  createRole: async (
    body: RoleFormPayload,
  ): Promise<{ message: string; data: { _id: string } }> => {
    const res = await apiClient.post("/permission/role", body);
    return res.data;
  },
  updateRole: async (
    id: string,
    body: { label: string; rank: number },
  ): Promise<{ message: string }> => {
    const res = await apiClient.put(`/permission/role/${id}`, body);
    return res.data;
  },
  updatePermissions: async (
    roleId: string,
    body: { grant: string[]; revoke: string[] },
  ): Promise<{ message: string }> => {
    const res = await apiClient.patch(
      `/permission/role/${roleId}/permissions`,
      body,
    );
    return res.data;
  },
  resetPermissions: async (roleId: string): Promise<void> => {
    await apiClient.put(`/permission/role/${roleId}/reset`);
  },
};

export const roleApi = { queries, mutations };
