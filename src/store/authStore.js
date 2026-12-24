import { create } from 'zustand';

import { setSessionExpiredHandler } from '@/api/client';
import { authService } from '@/features/auth/services/authService';
import { tokenStorage } from '@/features/auth/services/tokenStorage';
import { unregisterPush } from '@/features/notifications/push';

import { useSupportStore } from './supportStore';

export const useAuthStore = create((set, get) => ({
    status: 'loading', // loading | authenticated | signedOut
    seller: null, // GET /auth/seller/me

    restoreSession: async () => {
        try {
            const tokens = await tokenStorage.load();
            set({ status: tokens ? 'authenticated' : 'signedOut' });
            if (tokens) void get().loadSeller();
        }
        catch {
            set({ status: 'signedOut' });
        }
    },

    /** Fetches the seller profile. Returns it, or null on failure. */
    loadSeller: async () => {
        try {
            const seller = await authService.me();
            set({ seller });
            return seller;
        }
        catch {
            return null;
        }
    },

    /** `seller` may be passed when the caller already fetched it. */
    completeSignIn: async (tokens, seller = null) => {
        await tokenStorage.save(tokens);
        set({ status: 'authenticated', seller });
        if (!seller) void get().loadSeller();
    },

    setSeller: (seller) => set({ seller }),

    logout: async () => {
        const tokens = tokenStorage.get();
        // Sign out of the support chat first, so the next person on this phone never sees it.
        await useSupportStore.getState().logout();
        // Stop pushes to this phone while the token still works.
        if (tokens) await unregisterPush();
        try {
            if (tokens) await authService.logout({ refresh_token: tokens.refresh_token });
        }
        catch {
            // Logout is best-effort server-side; always clear locally.
        }
        await tokenStorage.clear();
        set({ status: 'signedOut', seller: null });
    },
}));

// If the refresh token is rejected, end the session locally.
setSessionExpiredHandler(() => {
    void useSupportStore.getState().logout();
    void tokenStorage.clear();
    useAuthStore.setState({ status: 'signedOut', seller: null });
});
