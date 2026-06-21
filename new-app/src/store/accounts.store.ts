import { create } from "zustand";
import { SocialMediaAccount, PlatformAccount, CreateAccountPayload, CreatePlatformPayload } from "../types";
import { accountsApi } from "../api/endpoints/accounts.api";
import { platformsApi } from "../api/endpoints/platforms.api";

interface AccountsState {
  accounts: SocialMediaAccount[];
  selectedAccount: SocialMediaAccount | null;
  isLoading: boolean;
  error: string | null;
  fetchAccounts: () => Promise<void>;
  fetchAccount: (id: string) => Promise<void>;
  createAccount: (payload: CreateAccountPayload) => Promise<SocialMediaAccount>;
  updateAccount: (id: string, payload: Partial<CreateAccountPayload>) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  addPlatform: (accountId: string, payload: CreatePlatformPayload) => Promise<void>;
  deletePlatform: (accountId: string, platformId: string) => Promise<void>;
  clearError: () => void;
}

export const useAccountsStore = create<AccountsState>((set, get) => ({
  accounts: [],
  selectedAccount: null,
  isLoading: false,
  error: null,

  fetchAccounts: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await accountsApi.getAll();
      if (!res.success) throw new Error(res.error);
      set({ accounts: res.data || [], isLoading: false });
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to fetch accounts", isLoading: false });
    }
  },

  fetchAccount: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const res = await accountsApi.getOne(id);
      if (!res.success) throw new Error(res.error);
      set({ selectedAccount: res.data || null, isLoading: false });
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to fetch account", isLoading: false });
    }
  },

  createAccount: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const res = await accountsApi.create(payload);
      if (!res.success || !res.data) throw new Error(res.error || "Failed to create");
      const newAccount = res.data;
      set((state) => ({ accounts: [newAccount, ...state.accounts], isLoading: false }));
      return newAccount;
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to create account", isLoading: false });
      throw err;
    }
  },

  updateAccount: async (id, payload) => {
    set({ isLoading: true, error: null });
    try {
      const res = await accountsApi.update(id, payload);
      if (!res.success) throw new Error(res.error);
      set((state) => ({
        accounts: state.accounts.map((a) => (a.id === id ? { ...a, ...res.data } : a)),
        selectedAccount: state.selectedAccount?.id === id ? { ...state.selectedAccount, ...res.data } : state.selectedAccount,
        isLoading: false,
      }));
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to update", isLoading: false });
      throw err;
    }
  },

  deleteAccount: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await accountsApi.delete(id);
      set((state) => ({ accounts: state.accounts.filter((a) => a.id !== id), isLoading: false }));
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : "Failed to delete", isLoading: false });
      throw err;
    }
  },

  addPlatform: async (accountId, payload) => {
    const res = await platformsApi.add(accountId, payload);
    if (!res.success || !res.data) throw new Error(res.error || "Failed to add platform");
    const newPlatform = res.data as PlatformAccount;
    set((state) => ({
      accounts: state.accounts.map((a) =>
        a.id === accountId ? { ...a, platforms: [...(a.platforms || []), newPlatform] } : a
      ),
      selectedAccount:
        state.selectedAccount?.id === accountId
          ? { ...state.selectedAccount, platforms: [...(state.selectedAccount.platforms || []), newPlatform] }
          : state.selectedAccount,
    }));
  },

  deletePlatform: async (accountId, platformId) => {
    await platformsApi.delete(accountId, platformId);
    set((state) => ({
      accounts: state.accounts.map((a) =>
        a.id === accountId ? { ...a, platforms: (a.platforms || []).filter((p) => p.id !== platformId) } : a
      ),
      selectedAccount:
        state.selectedAccount?.id === accountId
          ? { ...state.selectedAccount, platforms: (state.selectedAccount.platforms || []).filter((p) => p.id !== platformId) }
          : state.selectedAccount,
    }));
  },

  clearError: () => set({ error: null }),
}));
