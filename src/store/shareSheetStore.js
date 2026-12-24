import { create } from 'zustand';

/**
 * The share sheet. Anything that wants to share calls open(payload).
 * close() starts the slide-away; the host calls clear() when it has finished, so the
 * sheet keeps its content while it leaves.
 */
export const useShareSheetStore = create((set) => ({
    payload: null, // { title, message, url, subject, note? }
    visible: false,
    open: (payload) => set({ payload, visible: true }),
    close: () => set({ visible: false }),
    clear: () => set({ payload: null, visible: false }),
}));
