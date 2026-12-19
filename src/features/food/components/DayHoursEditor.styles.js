import { StyleSheet } from '@/theme/themedStyleSheet';
import { colors, spacing, typography } from '@/theme';

export const styles = StyleSheet.create(() => ({
    list: { gap: 0 },
    day: { paddingVertical: spacing.sm, gap: spacing.sm },
    border: { borderTopWidth: 1, borderTopColor: colors.border },
    head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    name: { width: 40, ...typography.bodyStrong, color: colors.text },
    summary: { flex: 1, ...typography.body, color: colors.text },
    closed: { color: colors.textMuted },
    link: { ...typography.bodyStrong, fontSize: 14, color: colors.primary },
    row: { flexDirection: 'row', gap: spacing.md },
    rowItem: { flex: 1 },
}));
