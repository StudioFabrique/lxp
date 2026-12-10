import apiClient from "../../../lib/axios";

export type TagRow = {
  id: number;
  name: string;
  color: string;
  canDelete: boolean;
  canUpdate: boolean;
  totalUses: number;
  parcours: { id: number; title: string }[];
};

const queries = {
  getAll: async (): Promise<TagRow[]> => {
    const res = await apiClient.get<TagRow[]>("/tag");
    return res.data;
  },
  getUnused: async (): Promise<{ id: number; name: string }[]> => {
    const res = await apiClient.get<{ id: number; name: string }[]>(
      "/tag/unused",
    );
    return res.data;
  },
};

const mutations = {
  deleteUnused: async (): Promise<number> => {
    const res = await apiClient.delete<{ count: number }>("/tag/unused");
    return res.data.count;
  },
  deleteOne: async (id: number): Promise<void> => {
    await apiClient.delete(`/tag/deleteSingle/${id}`);
  },
  deleteMany: async (ids: string[]): Promise<void> => {
    const idsQuery = ids.join(",");
    await apiClient.delete(`/tag/deleteMany/?ids=${idsQuery}`);
  },
  createTags: async (
    tags: { name: string; color: string }[],
  ): Promise<void> => {
    await apiClient.post("/tag", { tags });
  },
  updateTag: async (id: number, name: string): Promise<void> => {
    await apiClient.put(`/tag/${id}`, { name });
  },
};

export const tagApi = {
  queries,
  mutations,
};
