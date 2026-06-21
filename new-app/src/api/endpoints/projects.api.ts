import { apiClient } from "../client";
import { ApiResponse, Project } from "../../types";

export const projectsApi = {
  getAll: async (params?: { status?: string; accountId?: string }) => {
    const res = await apiClient.get<ApiResponse<Project[]>>("/projects", {
      params,
    });
    return res.data;
  },

  getPending: async () => {
    const res =
      await apiClient.get<ApiResponse<Project[]>>("/projects/pending");
    return res.data;
  },

  getOne: async (id: string) => {
    const res = await apiClient.get<ApiResponse<Project>>(`/projects/${id}`);
    return res.data;
  },

  reorderShots: async (projectId: string, orderedShotIds: string[]) => {
    const res = await apiClient.put<ApiResponse>(
      `/projects/${projectId}/shots/reorder`,
      { orderedShotIds }
    );
    return res.data;
  },

  delete: async (id: string) => {
    const res = await apiClient.delete<ApiResponse>(`/projects/${id}`);
    return res.data;
  },
};
