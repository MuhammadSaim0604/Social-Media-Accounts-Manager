import { apiClient } from "../client";
import {
  ApiResponse,
  SocialMediaAccount,
  CreateAccountPayload,
} from "../../types";

export const accountsApi = {
  getAll: async () => {
    const res =
      await apiClient.get<ApiResponse<SocialMediaAccount[]>>("/accounts");
    return res.data;
  },

  getOne: async (id: string) => {
    const res = await apiClient.get<ApiResponse<SocialMediaAccount>>(
      `/accounts/${id}`
    );
    return res.data;
  },

  create: async (payload: CreateAccountPayload) => {
    const res = await apiClient.post<ApiResponse<SocialMediaAccount>>(
      "/accounts",
      payload
    );
    return res.data;
  },

  update: async (id: string, payload: Partial<CreateAccountPayload>) => {
    const res = await apiClient.put<ApiResponse<SocialMediaAccount>>(
      `/accounts/${id}`,
      payload
    );
    return res.data;
  },

  delete: async (id: string) => {
    const res = await apiClient.delete<ApiResponse>(`/accounts/${id}`);
    return res.data;
  },
};
