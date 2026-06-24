import { apiClient } from "../client";
import { ApiResponse, Project } from "../../types";

export const videosApi = {
  getMergedVideos: async () => {
    const res = await apiClient.get<ApiResponse<Project[]>>("/videos");
    return res.data;
  },

  getMergedVideo: async (projectId: string) => {
    const res = await apiClient.get<ApiResponse<Project>>(`/videos/${projectId}`);
    return res.data;
  },

  requestMerge: async (projectId: string) => {
    const res = await apiClient.post<ApiResponse>(`/videos/${projectId}/merge`);
    return res.data;
  },

  getMergeStatus: async (projectId: string) => {
    const res = await apiClient.get<ApiResponse>(`/videos/${projectId}/merge-status`);
    return res.data;
  },

  uploadMergedVideo: async (projectId: string, fileUri: string, fileName = "merged.mp4") => {
    const formData = new FormData();
    formData.append("video", {
      uri: fileUri,
      type: "video/mp4",
      name: fileName,
    } as any);
    const res = await apiClient.post<ApiResponse<Project>>(
      `/videos/${projectId}/upload-merged`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return res.data;
  },

  addUploadRecord: async (projectId: string, platformAccountId: string) => {
    const res = await apiClient.post<ApiResponse>(`/videos/${projectId}/upload-record`, {
      platformAccountId,
    });
    return res.data;
  },

  removeUploadRecord: async (projectId: string, platformId: string) => {
    const res = await apiClient.delete<ApiResponse>(
      `/videos/${projectId}/upload-record/${platformId}`
    );
    return res.data;
  },
};
