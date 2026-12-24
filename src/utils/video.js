import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

/** What the server takes (it can't check these yet, so the app does): MP4, MOV or WEBM, 60 MB, 60 seconds. */
export const VIDEO_LIMITS = { maxSeconds: 60, maxBytes: 60 * 1024 * 1024 };

// In-app compression (both phones): 720p at ~2.5 Mbit/s, the same idea as WhatsApp. A 60 s clip lands around
// 15–20 MB whatever it was recorded at. Needs react-native-compressor in the build; without it, iPhone falls back
// to its own 720p export and Android uploads the original.
const compressor = (() => {
    try {
        return require('react-native-compressor');
    }
    catch {
        return null;
    }
})();
export const canCompressVideo = !!compressor?.Video;
const COMPRESS = { compressionMethod: 'manual', maxSize: 1280, bitrate: 2_500_000, preserveMetadata: false };

const TYPES = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', qt: 'video/quicktime', webm: 'video/webm' };
const ALLOWED = new Set(Object.values(TYPES));

/** Content-Type for a picked video, or null when it isn't MP4 / MOV / WEBM. */
export function videoTypeOf(video) {
    const mime = String(video.mimeType ?? '').toLowerCase();
    if (ALLOWED.has(mime)) return mime;
    const ext = String(video.uri).split('?')[0].split('.').pop()?.toLowerCase();
    return TYPES[ext] ?? null;
}

const sizeOf = (asset) => {
    if (asset.fileSize) return asset.fileSize;
    try {
        return new File(asset.uri).size ?? null;
    }
    catch {
        return null;
    }
};

/** "0:42" */
export const formatDuration = (ms) => {
    const s = Math.round((ms ?? 0) / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * Record or choose one video. iOS opens its trim screen (so a long clip can be cut to 60 s) and
 * re-encodes to 720p, which keeps the file small. Android hands back the file as recorded.
 * Returns { uri, mimeType, durationMs, bytes, kind: 'new' } or null; explains any rule it breaks.
 */
export async function pickVideo(fromCamera) {
    if (fromCamera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
            Alert.alert('Camera access needed', 'Allow camera access in Settings to record a video.');
            return null;
        }
    }
    const options = {
        mediaTypes: ['videos'],
        allowsEditing: true,
        videoMaxDuration: VIDEO_LIMITS.maxSeconds,
        quality: 1,
        // iPhone's own 720p export, only when the app can't compress (avoids encoding twice).
        ...(canCompressVideo ? {} : ImagePicker.UIImagePickerControllerQualityType?.Medium !== undefined ? { videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium } : {}),
        ...(canCompressVideo ? {} : ImagePicker.VideoExportPreset?.H264_1280x720 !== undefined ? { videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720 } : {}),
    };
    const result = fromCamera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled) return null;
    const asset = result.assets[0];
    const video = { uri: asset.uri, mimeType: asset.mimeType, durationMs: asset.duration ?? null, bytes: sizeOf(asset), kind: 'new' };

    if (!videoTypeOf(video)) {
        Alert.alert('Video not supported', 'Use an MP4, MOV or WEBM video.');
        return null;
    }
    if (video.durationMs && video.durationMs > VIDEO_LIMITS.maxSeconds * 1000 + 500) {
        Alert.alert('Video too long', `Videos can be up to ${VIDEO_LIMITS.maxSeconds} seconds. This one is ${formatDuration(video.durationMs)}. Trim it and try again.`);
        return null;
    }
    // Size is checked after compression (see checkVideoSize): a big original usually ends up well under 60 MB.
    if (!canCompressVideo && !checkVideoSize(video)) return null;
    return video;
}

/** True when the video is within 60 MB; otherwise explains and returns false. */
export function checkVideoSize(video) {
    if (video.bytes && video.bytes > VIDEO_LIMITS.maxBytes) {
        Alert.alert('Video too large', `Videos can be up to 60 MB. This one is ${Math.ceil(video.bytes / (1024 * 1024))} MB even after compressing. Record a shorter clip and try again.`);
        return false;
    }
    return true;
}

/**
 * Shrinks a picked video to 720p MP4 (~2.5 Mbit/s) and strips its location data. onProgress(0..1).
 * `onCancelReady(cancel)` hands over a function that stops it; a cancelled run resolves null.
 * Returns the smaller video, or the original if compressing isn't available, fails, or wouldn't save space.
 */
export async function compressVideo(video, onProgress, onCancelReady) {
    if (!canCompressVideo) return video;
    let cancelled = false;
    let id = null;
    onCancelReady?.(() => {
        cancelled = true;
        if (id) compressor.Video.cancelCompression(id);
    });
    try {
        const out = await compressor.Video.compress(video.uri, {
            ...COMPRESS,
            getCancellationId: (cancellationId) => {
                id = cancellationId;
                if (cancelled) compressor.Video.cancelCompression(cancellationId);
            },
        }, (p) => onProgress?.(Math.max(0, Math.min(1, p))));
        if (cancelled) return null;
        const uri = out.startsWith('file://') || out.startsWith('content://') ? out : `file://${out}`;
        const bytes = sizeOf({ uri });
        if (video.bytes && bytes && bytes >= video.bytes) return video;
        return { ...video, uri, mimeType: 'video/mp4', bytes: bytes ?? video.bytes, originalBytes: video.bytes };
    }
    catch {
        return cancelled ? null : video;
    }
}

/**
 * Upload speed and time left from a stream of "bytes sent so far". Smoothed so the numbers don't jump.
 * Returns an updater: (sent, total) => { sent, total, rate, eta } at most ~4 times a second (null in between),
 * plus always on the last byte.
 */
export function createSpeedMeter() {
    let lastAt = null;
    let lastSent = 0;
    let rate = 0;
    return (sent, total) => {
        const now = Date.now();
        const done = total > 0 && sent >= total;
        if (lastAt === null) {
            lastAt = now;
            lastSent = sent;
            return { sent, total, rate: 0, eta: null };
        }
        const dt = (now - lastAt) / 1000;
        if (dt < 0.25 && !done) return null;
        if (dt > 0) {
            const instant = (sent - lastSent) / dt;
            rate = rate ? rate * 0.7 + instant * 0.3 : instant;
        }
        lastAt = now;
        lastSent = sent;
        return { sent, total, rate, eta: rate > 0 && total > 0 ? Math.max(0, (total - sent) / rate) : null };
    };
}

/** 845 KB, 12.4 MB */
export const formatBytes = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`);

/** 820 KB/s, 1.6 MB/s */
export const formatRate = (bytesPerSecond) => `${formatBytes(bytesPerSecond)}/s`;

/** "12s left", "1:05 left" */
export const formatEta = (seconds) => {
    const s = Math.ceil(seconds);
    return s < 60 ? `${s}s left` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} left`;
};
