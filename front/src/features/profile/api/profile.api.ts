import apiClient from "../../../lib/axios";
import type Skill from "../../../utils/interfaces/skill";

/** Libellé affiché par rang de rôle (1 à 4), tel que saisi lors de l'onboarding. */
export type InstanceRoleLabels = Partial<Record<"1" | "2" | "3" | "4", string>>;

export type InstanceLogoResponse = { message: string };
export type InstanceSettings = {
  name: string;
  website: string;
  setupCompleted: boolean;
  hasLogo: boolean;
  enabledThemes: string[];
  emailTemplate: "minimal" | "gradient" | "editorial" | "soft" | "contrast" | "compact";
  roleLabels?: InstanceRoleLabels;
};

const queries = {
  getInformation: async () => {
    const res = await apiClient.get("/user/profile/information");
    return res.data;
  },
  getAccomplishments: async () => {
    const res = await apiClient.get("/user/my-accomplishment");
    return res.data;
  },
  getSkills: async (): Promise<Skill[]> => {
    const res = await apiClient.get<{ data: Skill[] }>("/user/profile/skills");
    return res.data.data;
  },
  getObservabilityStatus: async (): Promise<{ enabled: boolean }> => {
    const res = await apiClient.get<{ enabled: boolean }>(
      "/observability/status",
    );
    return res.data;
  },
  getInstanceSettings: async (): Promise<InstanceSettings> => {
    const res = await apiClient.get<InstanceSettings>("/instance-settings");
    return res.data;
  },
};

const mutations = {
  updateInformation: async (payload: FormData) => {
    const res = await apiClient.put("/user/profile/information", payload);
    return res.data;
  },
  deleteAvatar: async () => {
    const res = await apiClient.delete("/user/profile/avatar");
    return res.data;
  },
  updatePassword: async (payload: { oldPass: string; newPass: string }) => {
    const res = await apiClient.put("/user/profile/password", payload);
    return res.data;
  },
  promoteToRoot: async (token: string) => {
    const res = await apiClient.post("/auth/promote-root", { token });
    return res.data;
  },

  // Le logo et la couleur de fond sont portés par le même endpoint : la
  // couleur voyage dans le `FormData`, aux côtés du fichier quand il y en a un.
  saveInstanceLogo: async (payload: FormData): Promise<InstanceLogoResponse> => {
    const res = await apiClient.post<InstanceLogoResponse>(
      "/instance-logo",
      payload,
    );
    return res.data;
  },
  deleteInstanceLogo: async (): Promise<InstanceLogoResponse> => {
    const res = await apiClient.delete<InstanceLogoResponse>("/instance-logo");
    return res.data;
  },
  updateInstanceSettings: async (
    payload: FormData,
  ): Promise<InstanceSettings> => {
    const res = await apiClient.put<InstanceSettings>(
      "/instance-settings",
      payload,
    );
    return res.data;
  },
  addInstanceTheme: async (theme: string): Promise<InstanceSettings> => {
    const res = await apiClient.post<InstanceSettings>(
      "/instance-settings/themes",
      { theme },
    );
    return res.data;
  },
  sendInstanceTemplateTestEmail: async (): Promise<{ message: string }> => {
    const res = await apiClient.post<{ message: string }>(
      "/instance-settings/test-email",
    );
    return res.data;
  },
};

export const profileApi = { queries, mutations };
