import { StyleSheet } from '@/theme/themedStyleSheet';
import { colors, spacing, typography } from '@/theme';

export const styles = StyleSheet.create(() => ({
    cardTitle: { ...typography.section, color: colors.text },
    label: { ...typography.label, color: colors.textMuted },
    hint: { ...typography.caption, color: colors.textMuted },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    row: { flexDirection: 'row', gap: spacing.md },
    rowItem: { flex: 1 },
    dateRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
    dateLabel: { width: 96, ...typography.bodyStrong, color: colors.text, paddingBottom: spacing.md },
    dateInput: { flex: 1 },
}));
