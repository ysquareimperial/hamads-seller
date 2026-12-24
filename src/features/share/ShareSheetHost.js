import { FontAwesome6, Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Easing, Linking, Modal, Platform, Pressable, ScrollView, Share, Text, useWindowDimensions, View } from 'react-native';

import { useShareSheetStore } from '@/store/shareSheetStore';
import { colors } from '@/theme';

import { ShareCard } from './ShareCard';
import { CARD_RATIO } from './ShareCard.styles';
import { resolveShareCards } from './shareCards';
import { FALLBACK_BASE, cardPalette, dominantColor } from './imageColor';
import { styles } from './ShareSheetHost.styles';

// Loaded lazily so the app still runs (and says what's missing) if one isn't installed yet.
const load = (name) => {
    try {
        switch (name) {
            case 'viewshot': return require('react-native-view-shot');
            // The classic API (saveToLibraryAsync); SDK 58 moved it under /legacy.
            case 'media': return require('expo-media-library/legacy');
            case 'sharing': return require('expo-sharing');
            case 'clipboard': return require('expo-clipboard');
        }
    }
    catch { /* not installed */ }
    return null;
};

const missing = (pkg) => Alert.alert('One more step', `Install ${pkg} (npx expo install ${pkg}) and rebuild the app to use this.`);

const SIDE = 24; // space left of the first card
const GAP = 12;

/**
 * The share sheet, same as the buyer app's: picture cards (product / dish / shop / seller) tinted from the photo,
 * then save, share the picture, copy the link, WhatsApp and the rest. Mounted once at the root.
 */
export function ShareSheetHost() {
    const payload = useShareSheetStore((s) => s.payload);
    const visible = useShareSheetStore((s) => s.visible);
    const close = useShareSheetStore((s) => s.close);
    const { height } = useWindowDimensions();
    const [progress] = useState(() => new Animated.Value(0));

    useEffect(() => {
        if (!payload) return;
        if (visible) {
            Animated.timing(progress, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
        }
        else {
            Animated.timing(progress, { toValue: 0, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(({ finished }) => {
                if (finished) useShareSheetStore.getState().clear();
            });
        }
    }, [payload, visible, progress]);

    return (<Modal visible={!!payload} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      {payload ? <SheetContent key={payload.url} payload={payload} progress={progress} height={height} onClose={close}/> : null}
    </Modal>);
}

/** One round button in the row of ways to share. */
function Tile({ icon, label, onPress, disabled, bg, fg = bg ? '#FFFFFF' : colors.text }) {
    const glyph = icon.fa
        ? <FontAwesome6 name={icon.fa} brand={icon.brand} size={24} color={fg}/>
        : <Ionicons name={icon.ion} size={26} color={fg}/>;
    return (<Pressable accessibilityRole="button" accessibilityLabel={label} style={[styles.tile, disabled && styles.tileOff]} onPress={onPress} disabled={disabled}>
      <View style={[styles.tileIcon, { backgroundColor: bg ?? colors.border }]}>{glyph}</View>
      <Text style={styles.tileText} numberOfLines={1}>{label}</Text>
    </Pressable>);
}

function SheetContent({ payload, progress, height, onClose }) {
    const { width: screenW } = useWindowDimensions();
    // The cards are narrow enough that the start of the next one shows at the right edge.
    const cardW = Math.round(screenW * 0.58);
    const interval = cardW + GAP;

    const [cards, setCards] = useState([]);
    const [failed, setFailed] = useState(null);
    const [index, setIndex] = useState(0);
    const [ready, setReady] = useState({});
    const [bases, setBases] = useState({}); // card key -> [r, g, b] read from its photo
    const [settled, setSettled] = useState({}); // card key -> its colour has been worked out (or can't be)
    const [looks, setLooks] = useState({}); // card key -> which swatch
    const [busy, setBusy] = useState(false);
    const refs = useRef({});
    const pager = useRef(null);

    // A new payload mounts a new SheetContent (keyed by the Modal content), so this runs once per share.
    useEffect(() => {
        const subject = payload?.subject;
        if (!subject) return undefined;
        let alive = true;
        resolveShareCards(subject, (list) => alive && setCards(list)).catch((e) => alive && setFailed(e?.message || "Couldn't load the share cards."));
        return () => {
            alive = false;
        };
    }, [payload]);

    // Read each card's colour from its photo as the cards arrive.
    useEffect(() => {
        let alive = true;
        for (const c of cards) {
            if (!c.image) continue;
            dominantColor(c.image).then((rgb) => {
                if (!alive) return;
                if (rgb) setBases((b) => (b[c.key] ? b : { ...b, [c.key]: rgb }));
                setSettled((s) => (s[c.key] ? s : { ...s, [c.key]: true }));
            });
        }
        return () => {
            alive = false;
        };
    }, [cards]);

    const onReady = useCallback((key) => setReady((r) => (r[key] ? r : { ...r, [key]: true })), []);

    const card = cards[index];
    const link = card?.shareUrl ?? card?.url ?? payload?.url;
    const message = card?.message ?? payload?.message ?? '';
    // A card without a photo has no colour to read: it is settled straight away.
    const canCapture = !!card && !!ready[card.key] && (!card.image || !!settled[card.key]) && !busy;

    const tintFor = (c, variant = looks[c.key] ?? 0) => cardPalette(bases[c.key] ?? FALLBACK_BASE[c.theme] ?? FALLBACK_BASE.market, variant);

    const maxOffset = Math.max(0, SIDE * 2 + cards.length * cardW + (cards.length - 1) * GAP - screenW);
    const goTo = (i) => {
        setIndex(i);
        pager.current?.scrollTo({ x: Math.min(i * interval, maxOffset), animated: true });
    };
    const onPagerEnd = (e) => {
        const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
        const end = contentSize.width - layoutMeasurement.width;
        const i = contentOffset.x >= end - 4 ? cards.length - 1 : Math.round(contentOffset.x / interval);
        setIndex(Math.max(0, Math.min(i, cards.length - 1)));
    };

    // The current card as a PNG file; null if the package is missing.
    const capture = async () => {
        const vs = load('viewshot');
        if (!vs) {
            missing('react-native-view-shot');
            return null;
        }
        const uri = await vs.captureRef(refs.current[card.key], { format: 'png', quality: 1, result: 'tmpfile', width: 1080 });
        return uri.startsWith('file://') || uri.startsWith('content://') ? uri : `file://${uri}`;
    };

    const guard = async (fn) => {
        if (busy) return;
        setBusy(true);
        try {
            await fn();
        }
        catch (error) {
            Alert.alert('Something went wrong', String(error?.message ?? error ?? 'Please try again.'));
        }
        finally {
            setBusy(false);
        }
    };

    const saveImage = () => guard(async () => {
        const media = load('media');
        if (!media) return missing('expo-media-library');
        const perm = await media.requestPermissionsAsync(true);
        // "Limited" access still lets us add a photo.
        if (!perm.granted && perm.accessPrivileges !== 'limited' && perm.accessPrivileges !== 'all') {
            Alert.alert('Permission needed', 'Allow Hamads Seller to save photos in Settings, then try again.');
            return;
        }
        const uri = await capture();
        if (!uri) return;
        await media.saveToLibraryAsync(uri);
        Alert.alert('Saved', 'The image is in your gallery.');
    });

    // The phone's own share sheet with the picture: that is where Instagram, Snapchat, TikTok and WhatsApp Status are.
    const shareImage = () => guard(async () => {
        const sharing = load('sharing');
        if (!sharing) return missing('expo-sharing');
        const uri = await capture();
        if (!uri) return;
        if (!(await sharing.isAvailableAsync())) {
            Alert.alert('Not available', 'Sharing is not available on this device.');
            return;
        }
        await sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share', UTI: 'public.png' });
    });

    const copyLink = () => guard(async () => {
        const cb = load('clipboard');
        if (!cb) return missing('expo-clipboard');
        await cb.setStringAsync(link);
        Alert.alert('Copied', 'Link copied.');
    });

    const openUrl = (url) => {
        void Linking.openURL(url).catch(() => Alert.alert("Couldn't open it", 'That app or page could not be opened on this phone.'));
    };
    const text = `${message}\n${link}`;
    const enc = encodeURIComponent;

    // What each button does, looked up when it is pressed.
    const press = (key) => {
        switch (key) {
            case 'copy': return copyLink();
            case 'save': return saveImage();
            case 'image': return shareImage();
            case 'whatsapp': return openUrl(`https://wa.me/?text=${enc(text)}`);
            case 'sms': return openUrl(Platform.select({ ios: `sms:&body=${enc(text)}`, default: `sms:?body=${enc(text)}` }));
            case 'telegram': return openUrl(`https://t.me/share/url?url=${enc(link)}&text=${enc(message)}`);
            case 'x': return openUrl(`https://twitter.com/intent/tweet?text=${enc(message)}&url=${enc(link)}`);
            case 'facebook': return openUrl(`https://www.facebook.com/sharer/sharer.php?u=${enc(link)}`);
            case 'linkedin': return openUrl(`https://www.linkedin.com/sharing/share-offsite/?url=${enc(link)}`);
            case 'threads': return openUrl(`https://www.threads.net/intent/post?text=${enc(text)}`);
            case 'email': return openUrl(`mailto:?subject=${enc(payload?.title ?? 'Hamads')}&body=${enc(text)}`);
            case 'more': return void Share.share({ title: payload?.title, message: text }).catch(() => { });
            default: return undefined;
        }
    };

    const tiles = [
        { key: 'copy', label: 'Copy link', icon: { ion: 'link-outline' } },
        { key: 'save', label: 'Save image', icon: { ion: 'download-outline' }, needsCard: true },
        { key: 'image', label: 'Share image', icon: { ion: 'image-outline' }, needsCard: true },
        { key: 'whatsapp', label: 'WhatsApp', icon: { fa: 'whatsapp', brand: true }, bg: '#25D366' },
        { key: 'sms', label: 'Messages', icon: { ion: 'chatbubble' }, bg: '#34C759' },
        { key: 'telegram', label: 'Telegram', icon: { fa: 'telegram', brand: true }, bg: '#229ED9' },
        { key: 'x', label: 'X', icon: { fa: 'x-twitter', brand: true }, bg: '#000000' },
        { key: 'facebook', label: 'Facebook', icon: { fa: 'facebook-f', brand: true }, bg: '#1877F2' },
        { key: 'linkedin', label: 'LinkedIn', icon: { fa: 'linkedin-in', brand: true }, bg: '#0A66C2' },
        { key: 'threads', label: 'Threads', icon: { fa: 'threads', brand: true }, bg: '#000000' },
        { key: 'email', label: 'Email', icon: { ion: 'mail' }, bg: '#5E6AD2' },
        { key: 'more', label: 'More', icon: { ion: 'ellipsis-horizontal' } },
    ];

    const pageH = Math.round(cardW * CARD_RATIO);

    return (<View style={styles.root}>
      <Animated.View style={[styles.dim, { opacity: progress }]}>
        <Pressable style={styles.fill} onPress={onClose}/>
      </Animated.View>

      <Animated.View style={[styles.sheet, { transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }] }]}>
        <View style={styles.handle}/>

        {cards.length === 0 ? (<View style={[styles.loading, { height: pageH }]}>
            {failed ? <Text style={styles.text}>{failed}</Text> : <ActivityIndicator color={colors.primary}/>}
          </View>) : (<ScrollView ref={pager} horizontal showsHorizontalScrollIndicator={false} snapToInterval={interval} decelerationRate="fast" style={styles.pager} contentContainerStyle={[{ paddingHorizontal: SIDE, gap: GAP }, cards.length === 1 && { minWidth: screenW, justifyContent: 'center' }]} onMomentumScrollEnd={onPagerEnd}>
            {cards.map((c) => (<View key={c.key} style={styles.cardWrap}>
                <ShareCard ref={(n) => {
                    refs.current[c.key] = n;
                }} card={c} width={cardW} tint={tintFor(c)} onReady={onReady}/>
              </View>))}
          </ScrollView>)}

        {cards.length > 1 ? (<View style={styles.tabs}>
            {cards.map((c, i) => (<Pressable key={c.key} accessibilityRole="button" onPress={() => goTo(i)} style={[styles.tab, i === index && styles.tabOn]}>
                <Text style={[styles.tabText, i === index && styles.tabTextOn]}>{c.tab}</Text>
              </Pressable>))}
          </View>) : null}

        {card ? (<View style={styles.swatches}>
            {[0, 1, 2].map((v) => (<Pressable key={v} accessibilityRole="button" accessibilityLabel={`Style ${v + 1}`} onPress={() => setLooks((l) => ({ ...l, [card.key]: v }))} style={[styles.swatch, (looks[card.key] ?? 0) === v && styles.swatchOn, { backgroundColor: tintFor(card, v)[0] }]}/>))}
          </View>) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tiles} style={styles.pager}>
          {tiles.map((t) => (<Tile key={t.key} icon={t.icon} label={t.label} bg={t.bg} onPress={() => press(t.key)} disabled={t.needsCard ? !canCapture : !link}/>))}
        </ScrollView>
        {payload?.note ? <Text style={styles.note}>{payload.note}</Text> : null}
        <Text style={styles.hint}>For Instagram, Snapchat, TikTok or WhatsApp Status, tap Share image and choose the app.</Text>
      </Animated.View>
    </View>);
}
