import { create } from "zustand";
import { Project } from "../types";
import { videosApi } from "../api/endpoints/videos.api";
import { dashboardApi } from "../api/endpoints/dashboard.api";
import { DashboardStats } from "../types";

interface VideosState {
  mergedVideos: Project[];
  selectedVideo: Project | null;
  dashboardStats: DashboardStats | null;
  isLoading: boolean;
  error: string | null;
  fetchMergedVideos: () => Promise<void>;
  fetchMergedVideo: (projectId: string) => Promise<void>;
  fetchDashboardStats: () => Promise<void>;
  markUploaded: (projectId: string, platformAccountId: string) => Promise<void>;
  unmarkUploaded: (projectId: string, platformId: string) => Promise<void>;
  clearError: () => void;
}

export const useVideosStore = create<VideosState>((set) => ({
  mergedVideos: [],
  selectedVideo: null,
  dashboardStats: null,
  isLoading: false,
  error: null,

  fetchMergedVideos: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await videosApi.getMergedVideos();
      if (!res.success) throw new Error(res.error);
      set({ mergedVideos: res.data || [], isLoading: false });
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to fetch videos", isLoading: false });
    }
  },

  fetchMergedVideo: async (projectId) => {
    set({ isLoading: true, error: null });
    try {
      const res = await videosApi.getMergedVideo(projectId);
      if (!res.success || !res.data) throw new Error(res.error);
      set({ selectedVideo: res.data, isLoading: false });
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to fetch video", isLoading: false });
    }
  },

  fetchDashboardStats: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await dashboardApi.getStats();
      if (!res.success) throw new Error(res.error);
      set({ dashboardStats: res.data || null, isLoading: false });
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to fetch stats", isLoading: false });
    }
  },

  markUploaded: async (projectId, platformAccountId) => {
    const res = await videosApi.addUploadRecord(projectId, platformAccountId);
    if (!res.success) throw new Error(res.error || "Failed to mark upload");
    const updated = await videosApi.getMergedVideo(projectId);
    if (updated.success && updated.data) {
      set((state) => ({
        selectedVideo: updated.data!,
        mergedVideos: state.mergedVideos.map((v) =>
          v.id === projectId ? updated.data! : v
        ),
      }));
    }
  },

  unmarkUploaded: async (projectId, platformId) => {
    const res = await videosApi.removeUploadRecord(projectId, platformId);
    if (!res.success) throw new Error(res.error || "Failed to unmark upload");
    const updated = await videosApi.getMergedVideo(projectId);
    if (updated.success && updated.data) {
      set((state) => ({
        selectedVideo: updated.data!,
        mergedVideos: state.mergedVideos.map((v) =>
          v.id === projectId ? updated.data! : v
        ),
      }));
    }
  },

  clearError: () => set({ error: null }),
}));
