import { apiClient } from '@/api/client';
import { endpoints } from '@/api/endpoints';

const P = endpoints.payments;
const get = async (url) => (await apiClient.get(url)).data;

/** All amounts from these endpoints are in minor units (kobo). */
export const paymentsService = {
    wallet: () => get(P.wallet),
    transactions: () => get(P.transactions),
    banks: () => get(P.banks),
    bankAccounts: () => get(P.bankAccounts),
    payouts: () => get(P.payouts),
    async addBankAccount(payload) {
        const { data } = await apiClient.post(P.bankAccounts, payload);
        return data;
    },
    /** Makes this the payout account (the others stop being default). */
    async setDefaultBankAccount(id) {
        const { data } = await apiClient.patch(P.bankAccount(id), { is_default: true });
        return data;
    },
    /** Change bank / account number (checked with the bank again). */
    async updateBankAccount(id, changes) {
        const { data } = await apiClient.patch(P.bankAccount(id), changes);
        return data;
    },
    async deleteBankAccount(id) {
        await apiClient.delete(P.bankAccount(id));
    },
    /** Manual withdrawal. Only works when the backend runs payouts in manual mode. */
    async withdraw(bank_account_id, amount_minor) {
        const { data } = await apiClient.post(P.payouts, { bank_account_id, amount_minor });
        return data;
    },
};
