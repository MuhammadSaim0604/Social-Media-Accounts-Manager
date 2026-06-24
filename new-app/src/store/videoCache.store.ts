import { create } from "zustand";
import * as FileSystem from "expo-file-system/legacy";
import { SAM_CACHE_DIR, ensureDir } from "../utils/samStorage";

export { SAM_BASE_DIR, SAM_CACHE_DIR, SAM_SHOTS_DIR, SAM_MERGED_UPLOADED_DIR } from "../utils/samStorage";

const FALLBACK_CACHE_DIR = `${FileSystem.cacheDirectory}sam_cache/`;

interface VideoCacheState {
  cachedUris: Record<string, string>;
  downloadingIds: string[];
  getCachedUri: (projectId: string) => string | null;
  cacheVideo: (projectId: string, remoteUrl: string) => Promise<string | null>;
  registerLocalCache: (projectId: string, localUri: string) => void;
  isCaching: (projectId: string) => boolean;
  invalidateVideo: (projectId: string) => Promise<void>;
  clearAllVideoCache: () => Promise<void>;
  rehydrate: () => Promise<void>;
}

async function _downloadTo(remoteUrl: string, destUri: string): Promise<boolean> {
  try {
    const result = await FileSystem.downloadAsync(remoteUrl, destUri);
    return result.status === 200;
  } catch {
    return false;
  }
}

export const useVideoCacheStore = create<VideoCacheState>((set, get) => ({
  cachedUris: {},
  downloadingIds: [],

  getCachedUri: (projectId) => get().cachedUris[projectId] ?? null,

  isCaching: (projectId) => get().downloadingIds.includes(projectId),

  registerLocalCache: (projectId, localUri) => {
    set((s) => ({ cachedUris: { ...s.cachedUris, [projectId]: localUri } }));
  },

  rehydrate: async () => {
    const uris: Record<string, string> = {};

    const scanDir = async (dir: string) => {
      try {
        const info = await FileSystem.getInfoAsync(dir);
        if (!info.exists) return;
        const files = await FileSystem.readDirectoryAsync(dir);
        for (const file of files) {
          if (file.endsWith(".mp4")) {
            const id = file.replace(".mp4", "");
            if (!uris[id]) {
              const uri = `${dir}${file}`;
              const fi = await FileSystem.getInfoAsync(uri);
              if (fi.exists) uris[id] = uri;
            }
          }
        }
      } catch {}
    };

    await scanDir(SAM_CACHE_DIR);
    await scanDir(FALLBACK_CACHE_DIR);
    set({ cachedUris: uris });
  },

  cacheVideo: async (projectId, remoteUrl) => {
    const state = get();
    if (state.cachedUris[projectId]) return state.cachedUris[projectId];
    if (state.downloadingIds.includes(projectId)) return null;

    set((s) => ({ downloadingIds: [...s.downloadingIds, projectId] }));

    try {
      const samDest = `${SAM_CACHE_DIR}${projectId}.mp4`;
      const samDirOk = await ensureDir(SAM_CACHE_DIR);

      let finalUri: string | null = null;

      if (samDirOk) {
        const ok = await _downloadTo(remoteUrl, samDest);
        if (ok) finalUri = samDest;
      }

      console.log("Video cache download result", { projectId, finalUri });

      if (!finalUri) {
        await ensureDir(FALLBACK_CACHE_DIR);
        const fallbackDest = `${FALLBACK_CACHE_DIR}${projectId}.mp4`;
        const ok = await _downloadTo(remoteUrl, fallbackDest);
        if (ok) finalUri = fallbackDest;
      }

      if (finalUri) {
        set((s) => ({
          cachedUris: { ...s.cachedUris, [projectId]: finalUri! },
          downloadingIds: s.downloadingIds.filter((id) => id !== projectId),
        }));
        return finalUri;
      }

      throw new Error("All download destinations failed");
    } catch {
      set((s) => ({
        downloadingIds: s.downloadingIds.filter((id) => id !== projectId),
      }));
      return null;
    }
  },

  invalidateVideo: async (projectId) => {
    const uri = get().cachedUris[projectId];
    if (uri) {
      try {
        await FileSystem.deleteAsync(uri, { idempotent: true });
      } catch {}
    }
    set((s) => {
      const next = { ...s.cachedUris };
      delete next[projectId];
      return { cachedUris: next };
    });
  },

  clearAllVideoCache: async () => {
    for (const dir of [SAM_CACHE_DIR, FALLBACK_CACHE_DIR]) {
      try {
        const info = await FileSystem.getInfoAsync(dir);
        if (info.exists) {
          await FileSystem.deleteAsync(dir, { idempotent: true });
        }
      } catch {}
    }
    set({ cachedUris: {}, downloadingIds: [] });
  },
}));
