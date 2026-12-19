import { StyleSheet } from '@/theme/themedStyleSheet';
import { colors, spacing, typography } from '@/theme';

export const styles = StyleSheet.create(() => ({
    scroll: { padding: spacing.lg, gap: spacing.lg },
    current: { ...typography.bodyStrong, color: colors.text },
    hint: { ...typography.caption, color: colors.textMuted },
    link: { ...typography.bodyStrong, fontSize: 14, color: colors.primary, textAlign: 'center', paddingVertical: spacing.xs },
    linkOff: { color: colors.textMuted },
}));
