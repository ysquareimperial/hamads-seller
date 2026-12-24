import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Dimensions, PanResponder, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSupportStore } from '@/store/supportStore';
import { colors } from '@/theme';

import { styles } from './SupportFab.styles';

// Screens with a form and a save button at the bottom: the button would sit on top of it.
const HIDE_ON = /^\/(support|setup\/|profile|store\/products\/.|food\/menu\/.|food\/settings|payments\/bank)/;

const SIZE = 52;
const MARGIN = 16;
const TAP_SLOP = 6; // moved less than this: it was a tap, not a drag

const openSupport = () => router.push('/support');

// Latest safe-area insets, for the drag handlers (kept outside React so they can read it while dragging).
let safeArea = { top: 0, bottom: 0 };

/**
 * Floating Help button on the signed-in screens; tap opens Help & support. Drag it anywhere:
 * on release it slides to the nearer side, and keeps that spot for the rest of the session.
 */
export function SupportFab() {
    const pathname = usePathname();
    const chatVisible = useSupportStore((s) => s.visible);
    const unread = useSupportStore((s) => s.unread);
    const insets = useSafeAreaInsets();
    const [pressed, setPressed] = useState(false);

    useEffect(() => {
        safeArea = { top: insets.top, bottom: insets.bottom };
    }, [insets.top, insets.bottom]);

    // Built once: the position value and the drag handling. Handlers read the screen size when they run.
    const [{ pan, handlers }] = useState(() => {
        const { width, height } = Dimensions.get('window');
        let pos = useSupportStore.getState().fabPos ?? { x: width - MARGIN - SIZE, y: height - insets.bottom - 84 - SIZE };
        const value = new Animated.ValueXY(pos);
        let start = pos;
        let moved = false;

        const clamp = (x, y) => {
            const screen = Dimensions.get('window');
            const safe = safeArea;
            return {
                x: Math.min(Math.max(x, MARGIN), screen.width - MARGIN - SIZE),
                y: Math.min(Math.max(y, safe.top + MARGIN), screen.height - safe.bottom - MARGIN - SIZE),
            };
        };

        const responder = PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) + Math.abs(g.dy) > TAP_SLOP,
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: () => {
                start = pos;
                moved = false;
                setPressed(true);
            },
            onPanResponderMove: (_e, g) => {
                if (Math.abs(g.dx) + Math.abs(g.dy) > TAP_SLOP) moved = true;
                value.setValue(clamp(start.x + g.dx, start.y + g.dy));
            },
            onPanResponderRelease: (_e, g) => {
                setPressed(false);
                if (!moved) {
                    openSupport();
                    return;
                }
                const at = clamp(start.x + g.dx, start.y + g.dy);
                const screenWidth = Dimensions.get('window').width;
                pos = { x: at.x + SIZE / 2 < screenWidth / 2 ? MARGIN : screenWidth - MARGIN - SIZE, y: at.y };
                useSupportStore.getState().setFabPos(pos);
                Animated.spring(value, { toValue: pos, friction: 7, tension: 60, useNativeDriver: false }).start();
            },
            onPanResponderTerminate: () => {
                setPressed(false);
                Animated.spring(value, { toValue: pos, useNativeDriver: false }).start();
            },
        });
        return { pan: value, handlers: responder.panHandlers };
    });

    if (chatVisible || HIDE_ON.test(pathname)) return null;

    return (<Animated.View style={[styles.wrap, { transform: pan.getTranslateTransform() }]} {...handlers}>
      <View accessible accessibilityRole="button" accessibilityLabel={unread ? 'Help and support, new reply' : 'Help and support'} accessibilityHint="Drag to move it" onAccessibilityTap={openSupport} style={[styles.fab, pressed && styles.pressed]}>
        <MaterialCommunityIcons name="face-agent" size={30} color={colors.textOnPrimary}/>
        {unread ? <View style={styles.badge}/> : null}
      </View>
    </Animated.View>);
}
