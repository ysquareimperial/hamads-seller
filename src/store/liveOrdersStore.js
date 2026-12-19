import { create } from 'zustand';

/**
 * Latest status pushed over the socket, per seller order: { [seller_order_id]: { status, stage, updated_at } }.
 * Cards merge this over what they fetched, so they change in place without a refetch.
 */
export const useLiveOrders = create((set) => ({
    orders: {},
    update: (e) => set((s) => {
        const prev = s.orders[e.seller_order_id];
        if (prev?.updated_at && e.updated_at && prev.updated_at > e.updated_at) return s;
        return { orders: { ...s.orders, [e.seller_order_id]: { status: e.status, stage: e.stage, updated_at: e.updated_at } } };
    }),
    clear: () => set({ orders: {} }),
}));

const newer = (live, item) => !(item?.updated_at && live.updated_at && item.updated_at > live.updated_at);

/** A fetched seller order with its latest pushed status/stage. */
export function useLiveOrder(order) {
    const live = useLiveOrders((s) => (order ? s.orders[order.id] : undefined));
    if (!order || !live || !newer(live, order)) return order;
    return { ...order, status: live.status ?? order.status, stage: live.stage ?? order.stage };
}

/** A pickup job with its order's latest pushed stage. */
export function useLiveJob(job) {
    const live = useLiveOrders((s) => (job ? s.orders[job.seller_order_id] : undefined));
    if (!job || !live?.stage) return job;
    return { ...job, stage: live.stage };
}
