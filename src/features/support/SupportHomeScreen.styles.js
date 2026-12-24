import { colors, radius, shadows, spacing, typography } from '@/theme';
import { StyleSheet } from '@/theme/themedStyleSheet';

export const styles = StyleSheet.create(() => ({
    content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
    hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
    logo: { width: 64, height: 64, borderRadius: 16 },
    heroTitle: { ...typography.heading, color: colors.text, marginTop: spacing.sm },
    heroText: { ...typography.subtitle, color: colors.textMuted, textAlign: 'center', maxWidth: 300 },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: 72,
        padding: spacing.lg,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
        ...shadows.card,
    },
    cardPressed: { opacity: 0.85 },
    iconTile: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
    badge: {
        position: 'absolute',
        top: -2,
        right: -2,
        width: 12,
        height: 12,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: colors.surface,
        backgroundColor: colors.danger,
    },
    cardText: { flex: 1, gap: 2 },
    cardTitle: { ...typography.label, color: colors.textMuted, textTransform: 'uppercase' },
    cardValue: { ...typography.bodyStrong, color: colors.text },
    cardHint: { ...typography.caption, color: colors.textMuted },
}));
