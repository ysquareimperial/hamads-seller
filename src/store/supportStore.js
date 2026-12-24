import { create } from 'zustand';

import { supportService } from '@/features/support/supportService';
import { getErrorMessage, statusOf } from '@/utils/getErrorMessage';

/**
 * Live chat (Tawk.to) state. The chat WebView is mounted once and kept alive while the seller is signed in:
 * leaving the chat only hides it, so reopening is instant. It is unmounted on logout, after Tawk_API.logout().
 */
const initial = {
    mounted: false, // WebView exists (stays true until logout)
    visible: false, // chat on screen
    login: null, // { userId, name, email, hash, role } — in memory only, never stored
    loading: false,
    error: null,
    unavailable: false, // 503: chat not configured, hide Help
    unread: false, // agent replied while the chat was hidden
    status: null, // 'online' | 'away' | 'offline' from Tawk_API.getStatus()
};

let inject = null; // set by the host: runs JS inside the chat page

export const useSupportStore = create((set, get) => ({
    ...initial,
    fabPos: null, // { x, y } where the seller dragged the Help button (kept across logout)
    setFabPos: (fabPos) => set({ fabPos }),

    setInjector: (fn) => {
        inject = fn;
    },

    fetchLogin: async () => {
        set({ loading: true, error: null });
        try {
            set({ login: await supportService.tawkLogin(), loading: false });
        }
        catch (e) {
            const code = statusOf(e);
            if (code === 503)
                set({ unavailable: true, visible: false, loading: false });
            else if (code === 429 && get().login)
                set({ loading: false }); // asked too often: keep using the last login
            else
                set({ loading: false, error: code === 429 ? 'Too many attempts. Please try again in a few minutes.' : getErrorMessage(e) });
        }
    },

    open: () => {
        const { login, loading, mounted } = get();
        set({ mounted: true, visible: true, unread: false });
        if (!login && !loading)
            void get().fetchLogin();
        // Coming back to a chat that was minimised inside the widget: bring it up again.
        if (mounted)
            inject?.('window.Tawk_API && Tawk_API.maximize && Tawk_API.maximize(); true;');
    },

    hide: () => set({ visible: false }),

    /** Sign-in failed inside Tawk: drop this login and try again with a fresh one. */
    relogin: () => {
        set({ login: null });
        void get().fetchLogin();
    },

    onAgentMessage: () => {
        if (!get().visible)
            set({ unread: true });
    },

    setStatus: (status) => set({ status }),

    /** On Hamads logout: sign out of Tawk so the next person never sees this chat, then unmount. */
    logout: async () => {
        if (get().mounted && inject) {
            inject('window.Tawk_API && Tawk_API.logout && Tawk_API.logout(function () {}); true;');
            await new Promise((r) => setTimeout(r, 600));
        }
        inject = null;
        set(initial);
    },
}));
