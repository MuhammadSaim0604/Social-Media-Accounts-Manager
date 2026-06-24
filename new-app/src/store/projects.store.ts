import { create } from "zustand";
import { Project, Shot } from "../types";
import { projectsApi } from "../api/endpoints/projects.api";
import { videosApi } from "../api/endpoints/videos.api";

const PENDING_TTL_MS = 5 * 60 * 1000;
const PROJECT_TTL_MS = 2 * 60 * 1000;

interface ProjectsState {
  pendingProjects: Project[];
  pendingLastFetchedAt: number | null;
  allProjects: Project[];
  allProjectsLastFetchedAt: number | null;
  selectedProject: Project | null;
  selectedProjectId: string | null;
  selectedProjectLastFetchedAt: number | null;
  arrangedShots: Shot[];
  isLoading: boolean;
  isUploading: boolean;
  uploadProgress: number;
  isMerging: boolean;
  error: string | null;
  fetchPending: (forceRefresh?: boolean) => Promise<void>;
  fetchAll: (params?: { status?: string; accountId?: string }, forceRefresh?: boolean) => Promise<void>;
  fetchProject: (id: string, forceRefresh?: boolean) => Promise<void>;
  createProject: (accountId: string) => Promise<Project>;
  uploadShot: (projectId: string, fileUri: string, fileName?: string, onProgress?: (n: number) => void) => Promise<Shot>;
  deleteShot: (projectId: string, shotId: string) => Promise<void>;
  setArrangedShots: (shots: Shot[]) => void;
  saveArrangement: (projectId: string) => Promise<void>;
  requestMerge: (projectId: string) => Promise<void>;
  pollMergeStatus: (projectId: string, onComplete: (project: Project) => void) => () => void;
  deleteProject: (id: string) => Promise<void>;
  clearError: () => void;
}

export const useProjectsStore = create<ProjectsState>((set, get) => ({
  pendingProjects: [],
  pendingLastFetchedAt: null,
  allProjects: [],
  allProjectsLastFetchedAt: null,
  selectedProject: null,
  selectedProjectId: null,
  selectedProjectLastFetchedAt: null,
  arrangedShots: [],
  isLoading: false,
  isUploading: false,
  uploadProgress: 0,
  isMerging: false,
  error: null,

  fetchPending: async (forceRefresh = false) => {
    const { pendingProjects, pendingLastFetchedAt } = get();
    const now = Date.now();
    const isFresh =
      pendingLastFetchedAt !== null &&
      now - pendingLastFetchedAt < PENDING_TTL_MS &&
      pendingProjects.length > 0;
    if (!forceRefresh && isFresh) return;

    set({ isLoading: true, error: null });
    try {
      const res = await projectsApi.getPending();
      if (!res.success) throw new Error(res.error);
      set({ pendingProjects: res.data || [], pendingLastFetchedAt: Date.now(), isLoading: false });
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to fetch", isLoading: false });
    }
  },

  fetchAll: async (params, forceRefresh = false) => {
    const { allProjects, allProjectsLastFetchedAt } = get();
    const now = Date.now();
    const isFresh =
      !params &&
      allProjectsLastFetchedAt !== null &&
      now - allProjectsLastFetchedAt < PENDING_TTL_MS &&
      allProjects.length > 0;
    if (!forceRefresh && isFresh) return;

    set({ isLoading: true, error: null });
    try {
      const res = await projectsApi.getAll(params);
      if (!res.success) throw new Error(res.error);
      set({
        allProjects: res.data || [],
        allProjectsLastFetchedAt: params ? null : Date.now(),
        isLoading: false,
      });
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to fetch projects", isLoading: false });
    }
  },

  fetchProject: async (id, forceRefresh = false) => {
    const { selectedProject, selectedProjectId, selectedProjectLastFetchedAt } = get();
    const now = Date.now();
    const isSame = selectedProjectId === id;
    const isFresh =
      selectedProjectLastFetchedAt !== null &&
      now - selectedProjectLastFetchedAt < PROJECT_TTL_MS;
    if (!forceRefresh && isSame && isFresh && selectedProject) return;

    set({ isLoading: true, error: null });
    try {
      const res = await projectsApi.getOne(id);
      if (!res.success || !res.data) throw new Error(res.error);
      const project = res.data;
      set({
        selectedProject: project,
        selectedProjectId: id,
        selectedProjectLastFetchedAt: Date.now(),
        arrangedShots: [...(project.shots || [])].sort((a, b) => a.position - b.position),
        isLoading: false,
      });
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to fetch project", isLoading: false });
    }
  },

  createProject: async (accountId) => {
    set({ isLoading: true, error: null });
    try {
      const res = await projectsApi.create(accountId);
      if (!res.success || !res.data) throw new Error(res.error || "Failed to create project");
      const project = res.data;
      set((state) => ({
        pendingProjects: [project, ...state.pendingProjects],
        pendingLastFetchedAt: null,
        selectedProject: project,
        selectedProjectId: project.id,
        selectedProjectLastFetchedAt: Date.now(),
        arrangedShots: [],
        isLoading: false,
      }));
      return project;
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to create project", isLoading: false });
      throw err;
    }
  },

  uploadShot: async (projectId, fileUri, fileName, _onProgress) => {
    set({ isUploading: true, uploadProgress: 0, error: null });
    try {
      const res = await projectsApi.uploadShot(projectId, fileUri, fileName);
      if (!res.success || !res.data) throw new Error(res.error || "Upload failed");
      const shot = res.data;
      set((state) => ({
        selectedProject: state.selectedProject
          ? {
              ...state.selectedProject,
              shots: [...(state.selectedProject.shots || []), shot],
              _count: { shots: (state.selectedProject._count?.shots ?? 0) + 1 },
            }
          : null,
        selectedProjectLastFetchedAt: Date.now(),
        isUploading: false,
        uploadProgress: 100,
      }));
      return shot;
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Upload failed", isUploading: false });
      throw err;
    }
  },

  deleteShot: async (projectId, shotId) => {
    const res = await projectsApi.deleteShot(projectId, shotId);
    if (!res.success) throw new Error(res.error || "Failed to delete shot");
    set((state) => {
      if (!state.selectedProject) return {};
      const shots = (state.selectedProject.shots || []).filter((s) => s.id !== shotId);
      return {
        selectedProject: {
          ...state.selectedProject,
          shots,
          _count: { shots: shots.length },
        },
        arrangedShots: state.arrangedShots.filter((s) => s.id !== shotId),
        selectedProjectLastFetchedAt: Date.now(),
      };
    });
  },

  setArrangedShots: (shots) => set({ arrangedShots: shots }),

  saveArrangement: async (projectId) => {
    const { arrangedShots } = get();
    const orderedShotIds = arrangedShots.map((s) => s.id);
    const res = await projectsApi.reorderShots(projectId, orderedShotIds);
    if (!res.success) throw new Error(res.error || "Failed to save arrangement");
    set((state) => ({
      selectedProject: state.selectedProject
        ? { ...state.selectedProject, status: "SHOTS_ARRANGED" }
        : null,
      selectedProjectLastFetchedAt: Date.now(),
    }));
  },

  requestMerge: async (projectId) => {
    set({ isMerging: true, error: null });
    try {
      const res = await videosApi.requestMerge(projectId);
      if (!res.success) throw new Error(res.error || "Merge request failed");
      set((state) => ({
        selectedProject: state.selectedProject
          ? { ...state.selectedProject, status: "MERGING" }
          : null,
        selectedProjectLastFetchedAt: Date.now(),
        pendingProjects: state.pendingProjects.filter((p) => p.id !== projectId),
        pendingLastFetchedAt: null,
      }));
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Merge failed", isMerging: false });
      throw err;
    }
  },

  pollMergeStatus: (projectId, onComplete) => {
    const interval = setInterval(async () => {
      try {
        const res = await videosApi.getMergeStatus(projectId);
        if (res.success && res.data) {
          const data = res.data as Project;
          if (data.status === "MERGED") {
            clearInterval(interval);
            set({ isMerging: false });
            onComplete(data);
          } else if (data.status === "SHOTS_ARRANGED") {
            clearInterval(interval);
            set({ isMerging: false, error: "Merge failed. Try again." });
          }
        }
      } catch {
        clearInterval(interval);
        set({ isMerging: false, error: "Failed to check merge status" });
      }
    }, 3000);
    return () => clearInterval(interval);
  },

  deleteProject: async (id) => {
    await projectsApi.delete(id);
    set((state) => ({
      pendingProjects: state.pendingProjects.filter((p) => p.id !== id),
      allProjects: state.allProjects.filter((p) => p.id !== id),
      pendingLastFetchedAt: null,
    }));
  },

  clearError: () => set({ error: null }),
}));
