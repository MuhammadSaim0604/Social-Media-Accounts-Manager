import { create } from "zustand";
import * as FileSystem from "expo-file-system/legacy";
import { ensureSamDirs, SAM_CACHE_DIR } from "../utils/samStorage";

export { SAM_BASE_DIR, SAM_CACHE_DIR, SAM_SHOTS_DIR, SAM_MERGED_UPLOADED_DIR } from "../utils/samStorage";

interface VideoCacheState {
  cachedUris: Record<string, string>;
  downloadingIds: string[];
  getCachedUri: (projectId: string) => string | null;
  ensureSamDirs: () => Promise<void>;
  cacheVideo: (projectId: string, remoteUrl: string) => Promise<string | null>;
  registerLocalCache: (projectId: string, localUri: string) => void;
  isCaching: (projectId: string) => boolean;
  invalidateVideo: (projectId: string) => Promise<void>;
  clearAllVideoCache: () => Promise<void>;
  rehydrate: () => Promise<void>;
}

export const useVideoCacheStore = create<VideoCacheState>((set, get) => ({
  cachedUris: {},
  downloadingIds: [],

  getCachedUri: (projectId) => get().cachedUris[projectId] ?? null,

  isCaching: (projectId) => get().downloadingIds.includes(projectId),

  ensureSamDirs: async () => {
    await ensureSamDirs();
  },

  registerLocalCache: (projectId, localUri) => {
    set((s) => ({ cachedUris: { ...s.cachedUris, [projectId]: localUri } }));
  },

  rehydrate: async () => {
    try {
      const ok = await ensureSamDirs();
      if (!ok) return;
      const files = await FileSystem.readDirectoryAsync(SAM_CACHE_DIR);
      const uris: Record<string, string> = {};
      for (const file of files) {
        if (file.endsWith(".mp4")) {
          const projectId = file.replace(".mp4", "");
          const uri = `${SAM_CACHE_DIR}${file}`;
          const info = await FileSystem.getInfoAsync(uri);
          if (info.exists) uris[projectId] = uri;
        }
      }
      set({ cachedUris: uris });
    } catch {}
  },

  cacheVideo: async (projectId, remoteUrl) => {
    const state = get();
    if (state.cachedUris[projectId]) return state.cachedUris[projectId];
    if (state.downloadingIds.includes(projectId)) return null;

    set((s) => ({ downloadingIds: [...s.downloadingIds, projectId] }));

    try {
      const ok = await ensureSamDirs();
      if (!ok) {
        set((s) => ({ downloadingIds: s.downloadingIds.filter((id) => id !== projectId) }));
        return null;
      }
      const destUri = `${SAM_CACHE_DIR}${projectId}.mp4`;
      const result = await FileSystem.downloadAsync(remoteUrl, destUri);
      if (result.status === 200) {
        set((s) => ({
          cachedUris: { ...s.cachedUris, [projectId]: destUri },
          downloadingIds: s.downloadingIds.filter((id) => id !== projectId),
        }));
        return destUri;
      }
      throw new Error(`Download failed: status ${result.status}`);
    } catch {
      set((s) => ({
        downloadingIds: s.downloadingIds.filter((id) => id !== projectId),
      }));
      return null;
    }
  },

  invalidateVideo: async (projectId) => {
    const uri = `${SAM_CACHE_DIR}${projectId}.mp4`;
    try {
      const info = await FileSystem.getInfoAsync(uri);
      if (info.exists) await FileSystem.deleteAsync(uri, { idempotent: true });
    } catch {}
    set((s) => {
      const next = { ...s.cachedUris };
      delete next[projectId];
      return { cachedUris: next };
    });
  },

  clearAllVideoCache: async () => {
    try {
      const info = await FileSystem.getInfoAsync(SAM_CACHE_DIR);
      if (info.exists) {
        await FileSystem.deleteAsync(SAM_CACHE_DIR, { idempotent: true });
        await FileSystem.makeDirectoryAsync(SAM_CACHE_DIR, { intermediates: true });
      }
    } catch {}
    set({ cachedUris: {}, downloadingIds: [] });
  },
}));
