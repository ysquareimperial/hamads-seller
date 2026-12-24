import { colors, shadows } from '@/theme';
import { StyleSheet } from '@/theme/themedStyleSheet';

export const styles = StyleSheet.create(() => ({
    wrap: { position: 'absolute', left: 0, top: 0, zIndex: 40, elevation: 40 },
    fab: {
        width: 52,
        height: 52,
        borderRadius: 26,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
        borderWidth: 2,
        borderColor: colors.surface,
        ...shadows.card,
        shadowOpacity: 0.25,
        elevation: 8,
    },
    pressed: { transform: [{ scale: 0.94 }] },
    badge: {
        position: 'absolute',
        top: 2,
        right: 2,
        width: 12,
        height: 12,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: colors.primary,
        backgroundColor: colors.danger,
    },
}));
