import { useEffect } from 'react';
import { AppState } from 'react-native';

import { apiClient } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { API_URL } from '@/config';
import { tokenStorage } from '@/features/auth/services/tokenStorage';
import { useAuthStore } from '@/store/authStore';
import { useLiveOrders } from '@/store/liveOrdersStore';
import { useNotificationStore } from '@/store/notificationStore';
import { useRefreshStore } from '@/store/refreshStore';

const MAX_BACKOFF_MS = 30_000;
const socketUrl = (token) => `${API_URL.replace(/^http/i, 'ws').replace(/\/$/, '')}${endpoints.notifications.socket}?token=${encodeURIComponent(token)}`;

/**
 * Live updates over /notifications/ws while signed in and the app is open:
 * - `order_status`: updates the matching order card in place (by seller_order_id, using `stage`).
 * - `notification`: refreshes the bell count and the order lists.
 * Reconnects with backoff; after a drop the lists refetch so nothing is missed.
 */
export function useOrderSocket() {
    const status = useAuthStore((s) => s.status);

    useEffect(() => {
        if (status !== 'authenticated' || !API_URL) return undefined;
        let ws = null;
        let timer = null;
        let attempt = 0;
        let stopped = false;
        let wasConnected = false;

        const refetch = () => {
            useRefreshStore.getState().bumpOrders();
            useRefreshStore.getState().bumpFoodOrders();
        };

        const schedule = () => {
            if (stopped) return;
            const delay = Math.min(MAX_BACKOFF_MS, 1000 * 2 ** attempt);
            attempt += 1;
            timer = setTimeout(connect, delay);
        };

        function connect() {
            if (stopped) return;
            const token = tokenStorage.get()?.access_token;
            if (!token) return;
            ws = new WebSocket(socketUrl(token));
            ws.onopen = () => {
                attempt = 0;
                if (wasConnected) refetch(); // missed events while away
                wasConnected = true;
            };
            ws.onmessage = (msg) => {
                let e;
                try {
                    e = JSON.parse(msg.data);
                }
                catch {
                    return;
                }
                if (e?.event === 'order_status' && e.seller_order_id) {
                    useLiveOrders.getState().update(e);
                }
                else if (e?.event === 'notification') {
                    void useNotificationStore.getState().refresh();
                    refetch();
                }
            };
            ws.onclose = (ev) => {
                ws = null;
                if (stopped) return;
                // Rejected token: any authed call refreshes it via the client, then reconnect.
                if (ev?.code === 1008 || ev?.code === 4001 || ev?.code === 4401 || ev?.code === 4003) {
                    apiClient.get(endpoints.auth.me).catch(() => { }).finally(schedule);
                }
                else schedule();
            };
            ws.onerror = () => { };
        }

        const stop = () => {
            clearTimeout(timer);
            if (ws) {
                ws.onclose = null;
                ws.close();
                ws = null;
            }
        };

        connect();
        const sub = AppState.addEventListener('change', (state) => {
            if (state === 'active') {
                if (!ws) {
                    clearTimeout(timer);
                    attempt = 0;
                    connect();
                }
            }
            else if (state === 'background') stop();
        });

        return () => {
            stopped = true;
            sub.remove();
            stop();
            useLiveOrders.getState().clear();
        };
    }, [status]);
}
