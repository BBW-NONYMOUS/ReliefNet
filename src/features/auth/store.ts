import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useDonationDraft } from '@/features/donor/donation';
import { useResidentDrafts } from '@/features/resident/drafts';
import { queryClient, queryPersister } from '@/services/queryClient';
import { clearTokens, getAccessToken, saveTokens } from '@/services/secureToken';
import { zustandStorage } from '@/services/storage';

import type { AuthResponse } from './api';
import type { User } from '@/types/domain';


export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

/**
 * Unsent drafts (report, aid request, donation incl. its clientRef idempotency key)
 * belong to the account that typed them. Never show them to another account on a
 * shared phone.
 */
function clearDrafts() {
  useDonationDraft.getState().reset();
  useResidentDrafts.getState().clearReport();
  useResidentDrafts.getState().clearRequest();
}

interface AuthState {
  /** Profile only — persisted in MMKV. The token lives in SecureStore. */
  user: User | null;
  status: AuthStatus;
  /** Set when a refresh failed, so Welcome can explain why. */
  expired: boolean;
  /** Last account that signed in on this device; lets an expired session keep its drafts. */
  lastUserId: string | null;
  hydrate: () => Promise<void>;
  signIn: (res: AuthResponse) => Promise<void>;
  setUser: (user: User) => void;
  signOut: (opts?: { expired?: boolean }) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      status: 'loading',
      expired: false,
      lastUserId: null,
      hydrate: async () => {
        const token = await getAccessToken();
        const { user, lastUserId } = get();
        set({
          status: token && user ? 'authenticated' : 'anonymous',
          user: token ? user : null,
          // Installs from before lastUserId existed: the persisted profile is the draft owner.
          lastUserId: lastUserId ?? user?.id ?? null,
        });
      },
      signIn: async (res) => {
        queryClient.clear();
        await queryPersister.removeClient();
        await saveTokens(res);
        if (get().lastUserId !== res.user.id) clearDrafts();
        set({ user: res.user, status: 'authenticated', expired: false, lastUserId: res.user.id });
      },
      setUser: (user) => set({ user }),
      signOut: async (opts) => {
        await clearTokens();
        // A deliberate sign-out drops drafts. An expired session keeps them so the same
        // person can sign back in and finish; signIn clears them if someone else does.
        if (!opts?.expired) clearDrafts();
        set({ user: null, status: 'anonymous', expired: Boolean(opts?.expired) });
      },
    }),
    {
      name: 'auth',
      storage: createJSONStorage(() => zustandStorage),
      // Never persist `status` — it's derived from SecureStore on launch.
      partialize: (s) => ({ user: s.user, lastUserId: s.lastUserId }),
    },
  ),
);

export const useUser = () => useAuthStore((s) => s.user);
export const useRole = () => useAuthStore((s) => s.user?.role ?? null);
