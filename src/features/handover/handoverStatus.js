export const HANDOVER = {
    rider_pickup: { label: 'Rider pickup', icon: 'bicycle', short: 'A Hamads rider collects it' },
    seller_dropoff: { label: 'You drop off', icon: 'walk', short: 'You bring it to the warehouse' },
};

// One status per card: the backend's `stage` (shipped/delivered win over the pickup step).
const STAGE = {
    awaiting_seller: { text: 'Choose handover', tone: 'warning' },
    awaiting_ready: { text: 'Get it ready', tone: 'warning' },
    awaiting_rider: { text: 'Waiting for rider', tone: 'neutral' },
    rider_assigned: { text: 'Rider coming', tone: 'primary' },
    collected: { text: 'With rider', tone: 'primary' },
    dropoff_expected: { text: 'Bring to warehouse', tone: 'warning' },
    at_warehouse: { text: 'At warehouse', tone: 'primary' },
    shipped: { text: 'Shipped', tone: 'primary' },
    delivered: { text: 'Delivered', tone: 'success' },
    cancelled: { text: 'Cancelled', tone: 'danger' },
};
export const stageOf = (x) => x?.stage ?? x?.status;
export const isPickupStage = (stage) => stage in STAGE;
export const stageStatus = (stage) => STAGE[stage] ?? { text: String(stage ?? '').replace(/_/g, ' '), tone: 'neutral' };
/** Badge for a pickup job, by its stage. */
export const jobStatus = (job) => stageStatus(stageOf(job));

export const PICKUP_FILTERS = [
    { value: null, label: 'All' },
    { value: 'awaiting_ready', label: 'Mark ready' },
    { value: 'dropoff_expected', label: 'To drop off' },
    { value: 'awaiting_rider', label: 'Finding rider' },
    { value: 'rider_assigned', label: 'Rider coming' },
    { value: 'collected', label: 'Collected' },
    { value: 'at_warehouse', label: 'At warehouse' },
    { value: 'shipped', label: 'Shipped' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'cancelled', label: 'Cancelled' },
];

/** The seller can switch handover (and cancel) only until a rider is assigned. */
export const canSwitch = (job) => ['awaiting_seller', 'awaiting_rider', 'dropoff_expected'].includes(job?.status);

/** What the seller should do now, in one line. */
export function jobInstruction(job) {
    switch (stageOf(job)) {
        case 'awaiting_ready':
            return 'Get the order ready, then tap Ready for pickup so we send a rider.';
        case 'shipped':
            return 'Shipped: on its way to the customer.';
        case 'delivered':
            return 'Delivered. Your earnings are released after the hold period.';
        case 'awaiting_seller':
            return 'Choose how to get it to Hamads: rider pickup or drop-off at the warehouse.';
        case 'awaiting_rider':
            return 'Waiting for a Hamads rider. Nothing to do for now.';
        case 'rider_assigned':
            return job.rider_name ? `${job.rider_name} is coming to collect. Hand the parcel to the rider.` : 'A rider is coming to collect. Hand the parcel to the rider.';
        case 'collected':
            return 'The rider has it, on the way to the warehouse.';
        case 'dropoff_expected':
            return job.warehouse_address ? `Bring this order to ${job.warehouse_name ?? 'the warehouse'}: ${job.warehouse_address}.` : 'Bring this order to the Hamads warehouse.';
        case 'at_warehouse':
            return 'Received at the warehouse. Hamads packs and ships it.';
        case 'cancelled':
            return job.note ? `Cancelled: ${job.note}` : 'Cancelled. The customer is refunded.';
        default:
            return null;
    }
}

export const itemsLine = (items = []) => items.map((i) => `${i.quantity}× ${i.product_name}${i.variant_label ? ` (${i.variant_label})` : ''}`).join(', ');

/** Pickup fee rule shown to sellers (from the backend's warehouse plan). */
export const PICKUP_FEE_RULE = '20% of the items, at most ₦1,000, taken from your earnings';
