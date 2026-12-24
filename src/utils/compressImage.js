import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/**
 * Upload-size presets. Every photo is made square (centre crop if the seller didn't crop it).
 * maxEdge = side in px; targetBytes = aim for files at or under this.
 * 1080px square fills any phone screen; ~150 KB loads fast on mobile data.
 */
export const IMAGE_PRESETS = {
    product: { maxEdge: 1080, minEdge: 720, targetBytes: 160_000 },
    food: { maxEdge: 1080, minEdge: 720, targetBytes: 150_000 },
    avatar: { maxEdge: 400, minEdge: 300, targetBytes: 45_000 },
};

const MAX_QUALITY = 0.78;
const MIN_QUALITY = 0.45;
const SEARCH_STEPS = 4;
const DOWNSCALE = 0.8;

const sizeOf = (uri) => {
    try {
        return new File(uri).size ?? null;
    }
    catch {
        return null;
    }
};

const remove = (uri) => {
    try {
        new File(uri).delete();
    }
    catch {
        // temp file; the OS cleans the cache anyway
    }
};

const isJpeg = (image) => /jpe?g/i.test(image.mimeType ?? '') || /\.jpe?g($|\?)/i.test(image.uri);

async function encode(ref, quality) {
    const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress: quality });
    return { ...out, bytes: sizeOf(out.uri) ?? Infinity, quality };
}

/**
 * Highest JPEG quality (MIN..MAX) that fits targetBytes, by binary search. Every try re-encodes
 * the same decoded pixels, so quality never degrades across attempts. Returns the best fit,
 * or the smallest attempt if nothing fits.
 */
async function bestQuality(ref, targetBytes) {
    const first = await encode(ref, MAX_QUALITY);
    if (first.bytes <= targetBytes) return { result: first, fits: true };
    let lo = MIN_QUALITY;
    let hi = MAX_QUALITY;
    let fit = null;
    let smallest = first;
    for (let i = 0; i < SEARCH_STEPS; i += 1) {
        const q = i === 0 ? lo : (lo + hi) / 2;
        const tryOut = await encode(ref, q);
        if (tryOut.bytes <= targetBytes) {
            if (fit) remove(fit.uri);
            fit = tryOut;
            lo = q;
        }
        else {
            if (tryOut.bytes < smallest.bytes) {
                if (smallest !== first) remove(smallest.uri);
                smallest = tryOut;
            }
            else remove(tryOut.uri);
            hi = q;
            if (i === 0) break; // even the lowest quality is too big: shrink instead
        }
        if (hi - lo < 0.04) break;
    }
    if (fit) {
        remove(first.uri);
        if (smallest !== first) remove(smallest.uri);
        return { result: fit, fits: true };
    }
    if (smallest !== first) remove(first.uri);
    return { result: smallest, fits: false };
}

/**
 * Makes a picked photo square and light enough for buyers to load fast:
 * - crops to a centred square when it isn't one already,
 * - fixes orientation and strips EXIF (location etc.),
 * - scales the side down to the preset (never up),
 * - finds the best JPEG quality under the size target, shrinking further only if needed.
 * Small JPEGs that already fit are left alone. On any failure the original is returned,
 * so an upload is never blocked by compression.
 *
 * image: { uri, mimeType?, width?, height? } -> { uri, mimeType: 'image/jpeg', width, height }
 */
export async function compressImage(image, preset = IMAGE_PRESETS.product) {
    const { maxEdge, minEdge, targetBytes } = preset;
    try {
        const originalBytes = sizeOf(image.uri);
        const knownSquare = !!image.width && image.width === image.height;
        if (knownSquare && isJpeg(image) && originalBytes !== null && originalBytes <= targetBytes && image.width <= maxEdge) return image;

        const context = ImageManipulator.manipulate(image.uri);
        const source = await context.renderAsync();
        const { width, height } = source;
        const side = Math.min(width, height);
        const square = width === height;
        const crop = { originX: Math.floor((width - side) / 2), originY: Math.floor((height - side) / 2), width: side, height: side };
        let edge = Math.min(maxEdge, side);
        let best = null;

        for (let pass = 0; pass < 3; pass += 1) {
            let ref = source;
            if (!square || edge < side) {
                context.reset();
                if (!square) context.crop(crop);
                if (edge < side) context.resize({ width: Math.round(edge), height: Math.round(edge) });
                ref = await context.renderAsync();
            }
            const { result, fits } = await bestQuality(ref, targetBytes);
            if (ref !== source) ref.release?.();
            if (best) remove(best.uri);
            best = result;
            if (fits || edge * DOWNSCALE < minEdge) break;
            edge *= DOWNSCALE;
        }
        source.release?.();
        context.release?.();

        // Keep the original if it was already smaller (e.g. a well-compressed small JPEG).
        if (square && originalBytes !== null && isJpeg(image) && originalBytes <= best.bytes && side <= maxEdge) {
            remove(best.uri);
            return image;
        }
        return { ...image, uri: best.uri, mimeType: 'image/jpeg', width: best.width, height: best.height };
    }
    catch (e) {
        if (__DEV__) console.warn('[compressImage] using original:', e?.message ?? e);
        return image;
    }
}

/** Compresses one by one (keeps memory low with 10 large photos). onProgress(done, total). */
export async function compressImages(images, preset, onProgress) {
    const out = [];
    for (let i = 0; i < images.length; i += 1) {
        out.push(await compressImage(images[i], preset));
        onProgress?.(i + 1, images.length);
    }
    return out;
}
