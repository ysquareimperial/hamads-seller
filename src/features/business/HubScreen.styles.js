import { StyleSheet } from '@/theme/themedStyleSheet';
import { colors, spacing, typography } from '@/theme';

export const styles = StyleSheet.create(() => ({
    header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 14,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
    },
    avatarImage: { width: '100%', height: '100%' },
    avatarText: { fontSize: 16, fontWeight: '800', color: colors.textOnPrimary },
    headerText: { flex: 1 },
    hello: { ...typography.caption, color: colors.textMuted },
    name: { ...typography.section, color: colors.text },
    scroll: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
    intro: { gap: spacing.xs },
    title: { ...typography.title, color: colors.text },
    subtitle: { ...typography.subtitle, color: colors.textMuted },
}));
