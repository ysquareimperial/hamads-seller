import { StyleSheet } from '@/theme/themedStyleSheet';
import { colors, radius, shadows, spacing, typography } from '@/theme';

export const styles = StyleSheet.create(() => ({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.primarySoft,
        ...shadows.card,
    },
    icon: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
    text: { flex: 1, gap: 1 },
    label: { ...typography.label, color: colors.textMuted },
    value: { ...typography.title, fontSize: 22, color: colors.text },
    hint: { ...typography.caption, color: colors.textMuted },
    cta: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 8, paddingLeft: spacing.md, paddingRight: spacing.sm, borderRadius: radius.pill, backgroundColor: colors.primary },
    ctaText: { ...typography.caption, fontWeight: '700', color: colors.textOnPrimary },
}));
