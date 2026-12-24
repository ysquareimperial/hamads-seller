import { WEB_URL } from '@/config';
import { useShareSheetStore } from '@/store/shareSheetStore';
import { formatNaira } from '@/utils/format';

import { encodeId } from './shortCode';

/**
 * The same links the buyer app shares. With the buyer app installed they open the right screen;
 * otherwise the website opens.
 */
export const shareLinks = {
    product: (id) => `${WEB_URL}/p/${encodeId(id)}`,
    vendor: (id) => `${WEB_URL}/v/${encodeId(id)}`,
    dish: (id) => `${WEB_URL}/d/${encodeId(id)}`,
    store: (username) => `${WEB_URL}/s/${encodeURIComponent(username)}`,
};

/** A link that opens on a particular photo (the first photo needs no mark). */
export const withImage = (url, index) => (index > 0 ? `${url}?i=${index}` : url);

/**
 * What to share for each kind of thing. `subject` tells the share sheet what to build cards for;
 * `note` is shown under the buttons (e.g. the link only works once Hamads approves it).
 */
export const sharePayload = {
    product: (product) => ({
        title: product.name,
        message: `${product.name} on Hamads${product.price ? ` · ${formatNaira(product.price)}` : ''}`,
        url: shareLinks.product(product.id),
        subject: { kind: 'product', id: product.id },
        note: product.is_approved === false || product.is_active === false ? 'Customers can open this link once the product is approved and showing in your store.' : null,
    }),
    dish: (item, vendorName) => ({
        title: item.name,
        message: `${item.name}${vendorName ? ` from ${vendorName}` : ''} · ${formatNaira(item.price)} on Hamads`,
        url: shareLinks.dish(item.id),
        subject: { kind: 'dish', id: item.id },
    }),
    vendor: (vendor) => ({
        title: vendor.display_name,
        message: `${vendor.display_name} on Hamads. Order from their shop.`,
        url: shareLinks.vendor(vendor.id),
        subject: { kind: 'vendor', id: vendor.id },
        note: vendor.is_approved === false ? 'Customers can open your shop once Hamads approves it.' : null,
    }),
    store: (username, name) => ({
        title: name,
        message: `${name} on Hamads. See what they sell.`,
        url: shareLinks.store(username),
        subject: { kind: 'store', username },
    }),
};

/** Opens the Hamads share sheet: picture cards, save, WhatsApp, Instagram and more. */
export function share(payload) {
    useShareSheetStore.getState().open(payload);
}
