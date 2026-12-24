import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { colors } from '@/theme';
import { checkVideoSize, compressVideo, formatBytes, formatDuration, formatEta, formatRate, pickVideo } from '@/utils/video';

import { styles } from './VideoPicker.styles';

// Optional: a still from the video. Without expo-video-thumbnails the tile shows a video icon.
const thumbnails = (() => {
    try {
        return require('expo-video-thumbnails');
    }
    catch {
        return null;
    }
})();

/**
 * One video for a product or dish. value: { uri, kind: 'existing' | 'new', durationMs?, bytes? } | null.
 * Tap to record, choose, replace or remove. `upload` ({ sent, total, rate, eta }) shows the upload bar while saving.
 */
export function VideoPicker({ value, onChange, hint, disabled = false, upload = null, onCancelUpload }) {
    const [thumb, setThumb] = useState({ uri: null, for: null });
    const [compressing, setCompressing] = useState(null); // 0..1 while shrinking a new video
    const cancelCompress = useRef(null);
    const uri = value?.uri ?? null;

    useEffect(() => {
        if (!uri || !thumbnails) return undefined;
        let alive = true;
        thumbnails.getThumbnailAsync(uri, { time: 500, quality: 0.6 })
            .then((t) => alive && setThumb({ uri: t.uri, for: uri }))
            .catch(() => { });
        return () => {
            alive = false;
        };
    }, [uri]);

    const still = thumb.for === uri ? thumb.uri : null;

    const pick = async (fromCamera) => {
        const picked = await pickVideo(fromCamera);
        if (!picked) return;
        setCompressing(0);
        try {
            const video = await compressVideo(picked, setCompressing, (cancel) => {
                cancelCompress.current = cancel;
            });
            if (video && checkVideoSize(video)) onChange(video);
        }
        finally {
            cancelCompress.current = null;
            setCompressing(null);
        }
    };

    const open = () => {
        const actions = [
            { text: 'Record video', onPress: () => void pick(true) },
            { text: value ? 'Choose another' : 'Choose from library', onPress: () => void pick(false) },
        ];
        // Android shows at most 3 buttons: with a video, Remove replaces Cancel (tap outside to cancel).
        if (value) actions.push({ text: 'Remove video', style: 'destructive', onPress: () => onChange(null) });
        else actions.push({ text: 'Cancel', style: 'cancel' });
        Alert.alert('Video', 'Up to 60 seconds and 60 MB (MP4, MOV or WEBM).', actions, { cancelable: true });
    };

    return (<View style={styles.wrapper}>
      <Text style={styles.label}>VIDEO (OPTIONAL)</Text>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel={value ? 'Change video' : 'Add video'} disabled={disabled || compressing !== null} onPress={open} style={[styles.box, !value && styles.empty]}>
          {value ? (<>
              {still ? <Image source={{ uri: still }} style={styles.image} contentFit="cover"/> : <Ionicons name="videocam" size={28} color={colors.primary}/>}
              <View style={styles.play}>
                <Ionicons name="play" size={18} color="#FFFFFF"/>
              </View>
              {value.durationMs ? <Text style={styles.duration}>{formatDuration(value.durationMs)}</Text> : null}
            </>) : (<>
              <Ionicons name="videocam-outline" size={26} color={colors.primary}/>
              <Text style={styles.addText}>Add video</Text>
            </>)}
        </Pressable>
        <View style={styles.side}>
          <Text style={styles.status}>{compressing !== null ? 'Making the video smaller…' : value ? (value.kind === 'new' ? 'New video, uploads when you save' : 'Video added') : 'No video yet'}</Text>
          {compressing === null && value?.bytes ? (<Text style={styles.hint}>{value.originalBytes ? `${formatBytes(value.bytes)} (was ${formatBytes(value.originalBytes)})` : formatBytes(value.bytes)}</Text>) : null}
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        </View>
      </View>
      {compressing !== null ? (<ProgressRow pct={Math.round(compressing * 100)} text={`Compressing ${Math.round(compressing * 100)}%`} cancelLabel="Cancel compressing" onCancel={() => cancelCompress.current?.()}/>) : null}
      {upload ? <UploadBar upload={upload} onCancel={onCancelUpload}/> : null}
    </View>);
}

/** Bar, a line of text under it, and an X to stop. */
function ProgressRow({ pct, text, onCancel, cancelLabel }) {
    return (<View style={styles.upload}>
      <View style={styles.progressRow}>
        <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct }}>
          <View style={[styles.fill, { width: `${pct}%` }]}/>
        </View>
        {onCancel ? (<Pressable accessibilityRole="button" accessibilityLabel={cancelLabel} hitSlop={10} onPress={onCancel} style={styles.cancel}>
            <Ionicons name="close" size={16} color={colors.text}/>
          </Pressable>) : null}
      </View>
      <Text style={styles.uploadText}>{text}</Text>
    </View>);
}

/** 45% · 8.2 MB of 18.6 MB · 820 KB/s · 13s left */
function UploadBar({ upload, onCancel }) {
    const { sent, total, rate, eta } = upload;
    const pct = total > 0 ? Math.min(100, Math.round((sent / total) * 100)) : 0;
    const parts = [
        `${pct}%`,
        total > 0 ? `${formatBytes(sent)} of ${formatBytes(total)}` : null,
        rate > 0 ? formatRate(rate) : 'Starting…',
        eta !== null && pct < 100 ? formatEta(eta) : pct >= 100 ? 'Finishing…' : null,
    ].filter(Boolean);
    return <ProgressRow pct={pct} text={parts.join(' · ')} cancelLabel="Cancel upload" onCancel={pct < 100 ? onCancel : undefined}/>;
}
