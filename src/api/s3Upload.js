import * as LegacyFS from 'expo-file-system/legacy';

import { compressImage, IMAGE_PRESETS } from '@/utils/compressImage';
import { createSpeedMeter, videoTypeOf } from '@/utils/video';

const DEFAULT_TYPE = 'image/jpeg';

/** Content-Type for a picked image ({ uri, mimeType? }). */
export const contentTypeOf = (image) => {
    if (image.mimeType?.startsWith('image/')) return image.mimeType;
    const ext = image.uri.split('?')[0].split('.').pop()?.toLowerCase();
    if (ext === 'png') return 'image/png';
    if (ext === 'webp') return 'image/webp';
    return DEFAULT_TYPE;
};

/** PUTs a local file to a presigned S3 URL. Content-Type must match what was presigned. */
export async function putToPresignedUrl(uri, uploadUrl, contentType) {
    const file = await fetch(uri);
    const blob = await file.blob();
    const put = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': contentType }, body: blob });
    if (!put.ok) {
        throw Object.assign(new Error(`S3 upload failed: ${put.status}`), { userMessage: 'The photo failed to upload. Please try again.' });
    }
}

/**
 * Single-image flow used by avatars and food items (compressed first):
 * `requestUrl(contentType)` -> { upload_url, s3_key }, then PUT, then resolve the key.
 */
export async function uploadSingleImage(picked, requestUrl, preset = IMAGE_PRESETS.food) {
    const image = await compressImage(picked, preset);
    const type = contentTypeOf(image);
    const { upload_url, s3_key } = await requestUrl(type);
    await putToPresignedUrl(image.uri, upload_url, type);
    return s3_key;
}

/**
 * One video, same three steps as a picture: `requestUrl(contentType)` -> { upload_url, s3_key }, PUT the file,
 * resolve the key (sent as video_key on the product or dish).
 * The file streams from disk (no copy in memory) and `onProgress({ sent, total, rate, eta })` reports
 * bytes sent, speed in bytes/s and seconds left, a few times a second.
 * `onCancelReady(cancel)` hands over a function that stops the upload; a cancelled upload rejects with
 * `error.cancelled = true` (and nothing is saved).
 */
export async function uploadVideo(video, requestUrl, onProgress, onCancelReady) {
    const type = videoTypeOf(video) ?? 'video/mp4';
    const { upload_url, s3_key } = await requestUrl(type);
    const meter = createSpeedMeter();
    const task = LegacyFS.createUploadTask(upload_url, video.uri, {
        httpMethod: 'PUT',
        uploadType: LegacyFS.FileSystemUploadType.BINARY_CONTENT,
        headers: { 'Content-Type': type },
    }, ({ totalBytesSent, totalBytesExpectedToSend }) => {
        const update = meter(totalBytesSent, totalBytesExpectedToSend || video.bytes || 0);
        if (update) onProgress?.(update);
    });
    let cancelled = false;
    onCancelReady?.(() => {
        cancelled = true;
        void task.cancelAsync().catch(() => { });
    });
    const cancelError = () => Object.assign(new Error('Video upload cancelled'), { cancelled: true, userMessage: 'Video upload cancelled. Nothing was saved. Tap save to try again, or remove the video.' });
    let result;
    try {
        result = await task.uploadAsync();
    }
    catch (e) {
        if (cancelled) throw cancelError();
        throw Object.assign(e instanceof Error ? e : new Error(String(e)), { userMessage: 'The video failed to upload. Check your connection and try again.' });
    }
    if (cancelled) throw cancelError();
    if (!result || result.status < 200 || result.status >= 300) {
        throw Object.assign(new Error(`S3 upload failed: ${result?.status}`), { userMessage: 'The video failed to upload. Please try again.' });
    }
    return s3_key;
}
