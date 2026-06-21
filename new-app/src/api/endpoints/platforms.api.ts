import { apiClient } from "../client";
import {
  ApiResponse,
  PlatformAccount,
  CreatePlatformPayload,
} from "../../types";

export const platformsApi = {
  getAll: async (accountId: string) => {
    const res = await apiClient.get<ApiResponse<PlatformAccount[]>>(
      `/accounts/${accountId}/platforms`
    );
    return res.data;
  },

  add: async (accountId: string, payload: CreatePlatformPayload) => {
    const res = await apiClient.post<ApiResponse<PlatformAccount>>(
      `/accounts/${accountId}/platforms`,
      payload
    );
    return res.data;
  },

  update: async (
    accountId: string,
    platformId: string,
    payload: Partial<CreatePlatformPayload>
  ) => {
    const res = await apiClient.put<ApiResponse<PlatformAccount>>(
      `/accounts/${accountId}/platforms/${platformId}`,
      payload
    );
    return res.data;
  },

  delete: async (accountId: string, platformId: string) => {
    const res = await apiClient.delete<ApiResponse>(
      `/accounts/${accountId}/platforms/${platformId}`
    );
    return res.data;
  },
};
