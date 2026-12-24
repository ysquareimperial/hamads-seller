// Reads the main colour of a picture so a share card can be tinted to match it.
// Needs `npx expo install expo-image-manipulator` and `npm install upng-js`. Without them (or if a picture can't be read)
// the card just keeps its default colour.

const cache = new Map();

function manipulator() {
    try {
        return require('expo-image-manipulator/legacy');
    }
    catch { /* not there in this version */ }
    try {
        return require('expo-image-manipulator');
    }
    catch { /* not installed */ }
    return null;
}

const toBytes = (base64) => {
    const bin = atob(base64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1)
        out[i] = bin.charCodeAt(i);
    return out;
};

function rgbToHsl(r, g, b) {
    const R = r / 255, G = g / 255, B = b / 255;
    const max = Math.max(R, G, B), min = Math.min(R, G, B);
    const l = (max + min) / 2;
    const d = max - min;
    if (d === 0)
        return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    let h;
    if (max === R)
        h = ((G - B) / d) % 6;
    else if (max === G)
        h = (B - R) / d + 2;
    else
        h = (R - G) / d + 4;
    return [((h * 60) + 360) % 360 / 360, s, l];
}

function hslToHex(h, s, l) {
    const k = (n) => (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const hex = (v) => Math.round(v * 255).toString(16).padStart(2, '0');
    return `#${hex(f(0))}${hex(f(8))}${hex(f(4))}`;
}

/** The most vivid, common colour of a small RGBA pixel list: [r, g, b]. Greyish pictures give their average. */
function dominant(rgba) {
    const bins = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
    let ar = 0, ag = 0, ab = 0, n = 0;
    for (let i = 0; i + 3 < rgba.length; i += 4) {
        if (rgba[i + 3] < 128)
            continue;
        const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
        ar += r; ag += g; ab += b; n += 1;
        const [h, s, l] = rgbToHsl(r, g, b);
        const w = s * (1 - Math.abs(2 * l - 1));
        if (w < 0.03)
            continue;
        const bin = bins[Math.min(11, Math.floor(h * 12))];
        bin.w += w; bin.r += r * w; bin.g += g * w; bin.b += b * w;
    }
    if (n === 0)
        return null;
    const best = bins.reduce((a, b) => (b.w > a.w ? b : a));
    if (best.w < n * 0.04)
        return [ar / n, ag / n, ab / n];
    return [best.r / best.w, best.g / best.w, best.b / best.w];
}

/** [r, g, b] for a picture's main colour, or null if it can't be read. Remembered per picture. */
export function dominantColor(uri) {
    if (!uri)
        return Promise.resolve(null);
    if (cache.has(uri))
        return cache.get(uri);
    const job = (async () => {
        try {
            const IM = manipulator();
            const UPNG = require('upng-js');
            if (!IM || !UPNG)
                return null;
            const small = await IM.manipulateAsync(uri, [{ resize: { width: 24 } }], { format: IM.SaveFormat.PNG, base64: true });
            const png = UPNG.decode(toBytes(small.base64).buffer);
            return dominant(new Uint8Array(UPNG.toRGBA8(png)[0]));
        }
        catch {
            return null;
        }
    })();
    cache.set(uri, job);
    return job;
}

/** What to tint with when a picture has no colour to read: the app's own two sides. */
export const FALLBACK_BASE = { market: [109, 99, 255], drops: [246, 199, 71] };

/** The three looks on the swatches: tinted, fading to dark, nearly black. Each is [top, bottom]. */
export function cardPalette(base, variant = 0) {
    const [h, s0] = rgbToHsl(base[0], base[1], base[2]);
    const s = Math.min(s0, 0.6) * 0.9;
    if (variant === 1)
        return [hslToHex(h, s, 0.36), hslToHex(h, s * 0.9, 0.1)];
    if (variant === 2)
        return [hslToHex(h, s * 0.4, 0.08), hslToHex(h, s * 0.4, 0.08)];
    return [hslToHex(h, s, 0.26), hslToHex(h, s, 0.26)];
}
