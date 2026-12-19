import { StyleSheet } from '@/theme/themedStyleSheet';
import { colors, radius, spacing, typography } from '@/theme';

export const styles = StyleSheet.create(() => ({
    wrapper: { gap: 6 },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: 'transparent' },
    rowPinned: { backgroundColor: colors.successSoft },
    rowError: { borderColor: colors.danger },
    text: { flex: 1, gap: 2 },
    title: { ...typography.bodyStrong, color: colors.primary },
    titlePinned: { color: colors.success },
    hint: { ...typography.caption, color: colors.textMuted },
    error: { ...typography.caption, color: colors.danger },
}));
