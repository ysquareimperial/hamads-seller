import { foodItemCache } from '@/features/food/foodCache';
import { foodVendorService } from '@/features/food/services/foodVendorService';
import { productService } from '@/features/products/services/productService';
import { storeService } from '@/features/store-preview/storeService';
import { useAuthStore } from '@/store/authStore';
import { useBusinessStore } from '@/store/businessStore';
import { formatNaira } from '@/utils/format';

import { shareLinks, withImage } from './shareService';

const first = (...values) => values.find((v) => typeof v === 'string' && v) ?? null;
const settle = (promise) => (promise ? promise.catch(() => null) : Promise.resolve(null));

// Same cards as the buyer app. Market things (products, sellers) share on indigo; food (dishes, shops) on yellow.
// `url` is what is printed on the card; `shareUrl` is what gets sent (it can point at one particular photo).
const productCard = (p, imageIndex = 0) => {
    const photos = p.image_urls ?? [];
    const at = imageIndex >= 0 && imageIndex < photos.length ? imageIndex : 0;
    return {
        key: `product:${p.id}:${at}`,
        kind: 'product',
        tab: 'Product',
        theme: 'market',
        label: p.category_name || 'Product',
        image: first(photos[at]),
        title: p.name,
        price: formatNaira(p.price),
        caption: p.store_name ? `Sold by ${p.store_name}` : null,
        url: shareLinks.product(p.id),
        shareUrl: withImage(shareLinks.product(p.id), at),
        message: `${p.name} on Hamads · ${formatNaira(p.price)}`,
    };
};

const dishCard = (item, vendorName) => ({
    key: `dish:${item.id}`,
    kind: 'dish',
    tab: 'Dish',
    theme: 'drops',
    label: item.category_label || item.category || 'Dish',
    image: first(item.image_urls?.[0], item.image_url),
    title: item.name,
    price: formatNaira(item.price),
    caption: vendorName ? `From ${vendorName}` : null,
    url: shareLinks.dish(item.id),
    message: `${item.name}${vendorName ? ` from ${vendorName}` : ''} · ${formatNaira(item.price)} on Hamads`,
});

/** shop: a VendorCard (public) or VendorOut (own). No picture means initials on the card. */
const shopCard = (shop, picture) => ({
    key: `shop:${shop.id}`,
    kind: 'shop',
    tab: 'Shop',
    theme: 'drops',
    label: 'Shop',
    image: first(shop.picture_url, picture),
    title: shop.display_name,
    price: null,
    caption: [shop.lga, shop.state].filter(Boolean).join(', ') || null,
    detail: shop.description,
    url: shareLinks.vendor(shop.id),
    message: `${shop.display_name} on Hamads. Order from their shop.`,
});

/** profile: a StoreProfile. No picture means initials on the card. */
const storeCard = (profile) => {
    const sells = [profile.food ? 'Food' : null, profile.products ? 'Products' : null].filter(Boolean).join(' & ');
    return {
        key: `store:${profile.username}`,
        kind: 'store',
        tab: 'Seller',
        theme: 'market',
        label: 'Seller',
        image: first(profile.picture_url),
        title: profile.name,
        price: null,
        caption: `@${profile.username}`,
        detail: sells ? `${sells} on Hamads` : null,
        url: shareLinks.store(profile.username),
        message: `${profile.name} on Hamads. See what they sell.`,
    };
};

/**
 * The seller's public page. Before anything is approved the public endpoint has nothing to show,
 * so the card falls back to what the seller's own account says.
 */
async function myProfile() {
    const seller = useAuthStore.getState().seller;
    if (!seller?.username) return { profile: null, seller };
    const profile = await settle(storeService.profile(seller.username));
    const fallback = {
        username: seller.username,
        name: seller.brand_name,
        picture_url: seller.profile_image_url ?? null,
        products: seller.sells === 'products' || seller.sells === 'both' ? {} : null,
        food: null,
    };
    return { profile: profile ?? fallback, seller };
}

/** The seller's own dish: from the list cache, or the menu if the cache is cold. */
async function myDish(id) {
    const cached = foodItemCache.get(id);
    if (cached) return cached;
    const list = await foodVendorService.listItems();
    foodItemCache.put(list);
    const item = list.find((i) => i.id === id);
    if (!item) throw new Error('This dish no longer exists.');
    return item;
}

/**
 * Cards for whatever is being shared (same set as the buyer app). onCards gets the full list each time
 * more are ready, so the first card shows straight away.
 *   product -> product, seller, food shop (if any)
 *   dish    -> dish, shop, seller (if they also sell products)
 *   shop    -> shop, seller (if they sell products)
 *   seller  -> seller, food shop (if any)
 */
export async function resolveShareCards(subject, onCards) {
    const push = (list) => onCards(list.filter(Boolean));
    const vendor = useBusinessStore.getState().vendor;
    const shopFrom = (profile, picture) => (profile?.food?.shop ? shopCard(profile.food.shop) : vendor ? shopCard(vendor, picture) : null);
    switch (subject.kind) {
        case 'product': {
            // The seller's own endpoint: works before approval, unlike the public one.
            const product = await productService.get(subject.id);
            const base = productCard(product, subject.image ?? 0);
            push([base]);
            const { profile, seller } = await myProfile();
            if (profile) push([base, storeCard(profile), shopFrom(profile, seller?.profile_image_url)]);
            return;
        }
        case 'dish': {
            const item = await myDish(subject.id);
            const dish = dishCard(item, vendor?.display_name);
            push([dish]);
            const { profile, seller } = await myProfile();
            push([dish, shopFrom(profile, seller?.profile_image_url), profile?.products ? storeCard(profile) : null]);
            return;
        }
        case 'vendor': {
            const { profile, seller } = await myProfile();
            const shop = shopFrom(profile, seller?.profile_image_url);
            if (!shop) throw new Error('No food shop to share yet.');
            push([shop, profile?.products ? storeCard(profile) : null]);
            return;
        }
        case 'store': {
            const { profile, seller } = await myProfile();
            if (!profile) throw new Error('Set a username to share your store.');
            push([storeCard(profile), shopFrom(profile, seller?.profile_image_url)]);
            return;
        }
        default:
            throw new Error('Nothing to share.');
    }
}
