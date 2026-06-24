import { apiClient } from "../client";
import { ApiResponse, Project, Shot } from "../../types";

export const projectsApi = {
  getAll: async (params?: { status?: string; accountId?: string }) => {
    const res = await apiClient.get<ApiResponse<Project[]>>("/projects", { params });
    return res.data;
  },

  getPending: async () => {
    const res = await apiClient.get<ApiResponse<Project[]>>("/projects/pending");
    return res.data;
  },

  getOne: async (id: string) => {
    const res = await apiClient.get<ApiResponse<Project>>(`/projects/${id}`);
    return res.data;
  },

  create: async (accountId: string) => {
    const res = await apiClient.post<ApiResponse<Project>>("/projects", { accountId });
    return res.data;
  },

  uploadShot: async (projectId: string, fileUri: string, fileName = "shot.mp4") => {
    const formData = new FormData();
    formData.append("video", {
      uri: fileUri,
      type: "video/mp4",
      name: fileName,
    } as any);
    const res = await apiClient.post<ApiResponse<Shot>>(
      `/projects/${projectId}/shots/upload`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return res.data;
  },

  deleteShot: async (projectId: string, shotId: string) => {
    const res = await apiClient.delete<ApiResponse>(`/projects/${projectId}/shots/${shotId}`);
    return res.data;
  },

  reorderShots: async (projectId: string, orderedShotIds: string[]) => {
    const res = await apiClient.put<ApiResponse>(`/projects/${projectId}/shots/reorder`, {
      orderedShotIds,
    });
    return res.data;
  },

  delete: async (id: string) => {
    const res = await apiClient.delete<ApiResponse>(`/projects/${id}`);
    return res.data;
  },
};
