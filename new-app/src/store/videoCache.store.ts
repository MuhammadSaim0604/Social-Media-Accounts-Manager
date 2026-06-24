import { create } from "zustand";
import * as FileSystem from "expo-file-system/legacy";

const CACHE_DIR = `${FileSystem.cacheDirectory}merged_videos/`;

interface VideoCacheState {
  cachedUris: Record<string, string>;
  downloadingIds: string[];
  getCachedUri: (projectId: string) => string | null;
  ensureCacheDir: () => Promise<void>;
  cacheVideo: (projectId: string, remoteUrl: string) => Promise<string | null>;
  isCaching: (projectId: string) => boolean;
  invalidateVideo: (projectId: string) => Promise<void>;
  clearAllVideoCache: () => Promise<void>;
  rehydrate: () => Promise<void>;
}

export const useVideoCacheStore = create<VideoCacheState>((set, get) => ({
  cachedUris: {},
  downloadingIds: [],

  getCachedUri: (projectId) => {
    return get().cachedUris[projectId] ?? null;
  },

  isCaching: (projectId) => {
    return get().downloadingIds.includes(projectId);
  },

  ensureCacheDir: async () => {
    const info = await FileSystem.getInfoAsync(CACHE_DIR);
    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(CACHE_DIR, { intermediates: true });
    }
  },

  rehydrate: async () => {
    try {
      await get().ensureCacheDir();
      const files = await FileSystem.readDirectoryAsync(CACHE_DIR);
      const uris: Record<string, string> = {};
      for (const file of files) {
        if (file.endsWith(".mp4")) {
          const projectId = file.replace(".mp4", "");
          const uri = `${CACHE_DIR}${file}`;
          const info = await FileSystem.getInfoAsync(uri);
          if (info.exists) {
            uris[projectId] = uri;
          }
        }
      }
      set({ cachedUris: uris });
    } catch {
    }
  },

  cacheVideo: async (projectId, remoteUrl) => {
    console.log("Caching video for projectId:", projectId, "from URL:", remoteUrl);
    const state = get();
    if (state.cachedUris[projectId]) return state.cachedUris[projectId];
    if (state.downloadingIds.includes(projectId)) return null;

    set((s) => ({ downloadingIds: [...s.downloadingIds, projectId] }));

    try {
      await get().ensureCacheDir();
      const destUri = `${CACHE_DIR}${projectId}.mp4`;
      const result = await FileSystem.downloadAsync(remoteUrl, destUri);
      if (result.status === 200) {
        set((s) => ({
          cachedUris: { ...s.cachedUris, [projectId]: destUri },
          downloadingIds: s.downloadingIds.filter((id) => id !== projectId),
        }));
        return destUri;
      }
      throw new Error(`Download failed with status ${result.status}`);
    } catch {
      set((s) => ({
        downloadingIds: s.downloadingIds.filter((id) => id !== projectId),
      }));
      return null;
    }
  },

  invalidateVideo: async (projectId) => {
    const uri = `${CACHE_DIR}${projectId}.mp4`;
    try {
      const info = await FileSystem.getInfoAsync(uri);
      if (info.exists) {
        await FileSystem.deleteAsync(uri, { idempotent: true });
      }
    } catch {}
    set((s) => {
      const next = { ...s.cachedUris };
      delete next[projectId];
      return { cachedUris: next };
    });
  },

  clearAllVideoCache: async () => {
    try {
      const info = await FileSystem.getInfoAsync(CACHE_DIR);
      if (info.exists) {
        await FileSystem.deleteAsync(CACHE_DIR, { idempotent: true });
      }
    } catch {}
    set({ cachedUris: {}, downloadingIds: [] });
  },
}));
