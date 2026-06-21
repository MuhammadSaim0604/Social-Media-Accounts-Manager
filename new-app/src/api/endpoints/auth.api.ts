import { apiClient } from "../client";
import { ApiResponse, LoginResponse } from "../../types";

export const authApi = {
  login: async (username: string, password: string) => {
    const res = await apiClient.post<ApiResponse<LoginResponse>>(
      "/auth/login",
      { username, password }
    );
    return res.data;
  },

  register: async (username: string, password: string) => {
    const res = await apiClient.post<ApiResponse<LoginResponse>>(
      "/auth/register",
      { username, password }
    );
    return res.data;
  },
};
