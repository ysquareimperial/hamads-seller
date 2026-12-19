import { StyleSheet } from '@/theme/themedStyleSheet';
import { colors, radius, shadows, spacing, typography } from '@/theme';

export const styles = StyleSheet.create(() => ({
    container: { gap: spacing.xs, marginBottom: spacing.lg },
    // logo files are 1200×250
    brand: { width: 168, height: 35, marginBottom: spacing.lg },
    icon: {
        width: 52,
        height: 52,
        borderRadius: radius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
        marginBottom: spacing.sm,
        ...shadows.button,
    },
    title: { ...typography.title, color: colors.text },
    subtitle: { ...typography.subtitle, color: colors.textMuted },
}));
