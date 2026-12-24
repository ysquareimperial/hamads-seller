import { apiClient } from '@/api/client';
import { endpoints } from '@/api/endpoints';

export const supportService = {
    /**
     * { userId, name, email, hash, role } for Tawk_API.login().
     * The hash is secret-derived: keep it in memory on the chat screen only, never log or store it.
     */
    async tawkLogin() {
        const { data } = await apiClient.get(endpoints.chat.tawkHash);
        return data;
    },
};
