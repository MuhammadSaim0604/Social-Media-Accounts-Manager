import { create } from "zustand";
import { Project } from "../types";
import { videosApi } from "../api/endpoints/videos.api";
import { dashboardApi } from "../api/endpoints/dashboard.api";
import { DashboardStats } from "../types";

const MERGED_VIDEOS_TTL_MS = 5 * 60 * 1000;
const SINGLE_VIDEO_TTL_MS = 2 * 60 * 1000;

interface VideosState {
  mergedVideos: Project[];
  mergedVideosLastFetchedAt: number | null;
  selectedVideo: Project | null;
  selectedVideoLastFetchedAt: number | null;
  selectedVideoId: string | null;
  dashboardStats: DashboardStats | null;
  isLoading: boolean;
  isUploading: boolean;
  error: string | null;
  fetchMergedVideos: (forceRefresh?: boolean) => Promise<void>;
  fetchMergedVideo: (projectId: string, forceRefresh?: boolean) => Promise<void>;
  updateSelectedVideo: (project: Project) => void;
  uploadMergedVideo: (projectId: string, fileUri: string, fileName?: string) => Promise<Project>;
  fetchDashboardStats: () => Promise<void>;
  markUploaded: (projectId: string, platformAccountId: string) => Promise<void>;
  unmarkUploaded: (projectId: string, platformId: string) => Promise<void>;
  clearError: () => void;
}

export const useVideosStore = create<VideosState>((set, get) => ({
  mergedVideos: [],
  mergedVideosLastFetchedAt: null,
  selectedVideo: null,
  selectedVideoLastFetchedAt: null,
  selectedVideoId: null,
  dashboardStats: null,
  isLoading: false,
  isUploading: false,
  error: null,

  fetchMergedVideos: async (forceRefresh = false) => {
    const { mergedVideos, mergedVideosLastFetchedAt } = get();
    const now = Date.now();
    const isFresh =
      mergedVideosLastFetchedAt !== null &&
      now - mergedVideosLastFetchedAt < MERGED_VIDEOS_TTL_MS &&
      mergedVideos.length > 0;
    if (!forceRefresh && isFresh) return;

    set({ isLoading: true, error: null });
    try {
      const res = await videosApi.getMergedVideos();
      if (!res.success) throw new Error(res.error);
      set({ mergedVideos: res.data || [], mergedVideosLastFetchedAt: Date.now(), isLoading: false });
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to fetch videos", isLoading: false });
    }
  },

  fetchMergedVideo: async (projectId, forceRefresh = false) => {
    const { selectedVideo, selectedVideoId, selectedVideoLastFetchedAt } = get();
    const now = Date.now();
    const isSameProject = selectedVideoId === projectId;
    const isFresh =
      selectedVideoLastFetchedAt !== null &&
      now - selectedVideoLastFetchedAt < SINGLE_VIDEO_TTL_MS;
    if (!forceRefresh && isSameProject && isFresh && selectedVideo) return;

    set({ isLoading: true, error: null });
    try {
      const res = await videosApi.getMergedVideo(projectId);
      if (!res.success || !res.data) throw new Error(res.error);
      set({
        selectedVideo: res.data,
        selectedVideoId: projectId,
        selectedVideoLastFetchedAt: Date.now(),
        isLoading: false,
      });
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to fetch video", isLoading: false });
    }
  },

  updateSelectedVideo: (project) => {
    set((state) => ({
      selectedVideo: project,
      selectedVideoId: project.id,
      selectedVideoLastFetchedAt: Date.now(),
      mergedVideos: state.mergedVideos.map((v) => (v.id === project.id ? project : v)),
    }));
  },

  uploadMergedVideo: async (projectId, fileUri, fileName) => {
    set({ isUploading: true, error: null });
    try {
      const res = await videosApi.uploadMergedVideo(projectId, fileUri, fileName);
      if (!res.success || !res.data) throw new Error(res.error || "Upload failed");
      const project = res.data;
      set((state) => ({
        selectedVideo: project,
        selectedVideoId: project.id,
        selectedVideoLastFetchedAt: Date.now(),
        mergedVideos: state.mergedVideos.some((v) => v.id === project.id)
          ? state.mergedVideos.map((v) => (v.id === project.id ? project : v))
          : [project, ...state.mergedVideos],
        mergedVideosLastFetchedAt: null,
        isUploading: false,
      }));
      return project;
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Upload failed", isUploading: false });
      throw err;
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
        selectedVideoId: projectId,
        selectedVideoLastFetchedAt: Date.now(),
        mergedVideos: state.mergedVideos.map((v) => (v.id === projectId ? updated.data! : v)),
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
        selectedVideoId: projectId,
        selectedVideoLastFetchedAt: Date.now(),
        mergedVideos: state.mergedVideos.map((v) => (v.id === projectId ? updated.data! : v)),
      }));
    }
  },

  clearError: () => set({ error: null }),
}));
