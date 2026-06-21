import { create } from "zustand";
import { Project, Shot } from "../types";
import { projectsApi } from "../api/endpoints/projects.api";
import { videosApi } from "../api/endpoints/videos.api";

interface ProjectsState {
  pendingProjects: Project[];
  allProjects: Project[];
  selectedProject: Project | null;
  arrangedShots: Shot[];
  isLoading: boolean;
  isMerging: boolean;
  error: string | null;
  fetchPending: () => Promise<void>;
  fetchAll: (params?: { status?: string; accountId?: string }) => Promise<void>;
  fetchProject: (id: string) => Promise<void>;
  setArrangedShots: (shots: Shot[]) => void;
  saveArrangement: (projectId: string) => Promise<void>;
  requestMerge: (projectId: string) => Promise<void>;
  pollMergeStatus: (projectId: string, onComplete: (project: Project) => void) => () => void;
  deleteProject: (id: string) => Promise<void>;
  clearError: () => void;
}

export const useProjectsStore = create<ProjectsState>((set, get) => ({
  pendingProjects: [],
  allProjects: [],
  selectedProject: null,
  arrangedShots: [],
  isLoading: false,
  isMerging: false,
  error: null,

  fetchPending: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await projectsApi.getPending();
      if (!res.success) throw new Error(res.error);
      set({ pendingProjects: res.data || [], isLoading: false });
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to fetch", isLoading: false });
    }
  },

  fetchAll: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const res = await projectsApi.getAll(params);
      if (!res.success) throw new Error(res.error);
      set({ allProjects: res.data || [], isLoading: false });
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to fetch projects", isLoading: false });
    }
  },

  fetchProject: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const res = await projectsApi.getOne(id);
      if (!res.success || !res.data) throw new Error(res.error);
      const project = res.data;
      set({
        selectedProject: project,
        arrangedShots: [...(project.shots || [])].sort((a, b) => a.position - b.position),
        isLoading: false,
      });
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to fetch project", isLoading: false });
    }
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
        pendingProjects: state.pendingProjects.filter((p) => p.id !== projectId),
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
    }));
  },

  clearError: () => set({ error: null }),
}));
