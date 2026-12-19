import { StyleSheet } from '@/theme/themedStyleSheet';
import { colors, radius, spacing, typography } from '@/theme';

export const styles = StyleSheet.create(() => ({
    wrapper: { gap: spacing.sm },
    section: { gap: 6 },
    title: { ...typography.label, color: colors.textMuted },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: spacing.md,
        paddingVertical: 6,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    chipOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    swatch: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: colors.border },
    label: { ...typography.caption, color: colors.text },
    labelOn: { color: colors.primary, fontWeight: '600' },
}));
