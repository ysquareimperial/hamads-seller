import { StyleSheet } from '@/theme/themedStyleSheet';
import { colors, radius, spacing, typography } from '@/theme';

export const styles = StyleSheet.create(() => ({
    wrapper: { gap: 6 },
    label: { ...typography.label, color: colors.textMuted },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    box: {
        width: 104,
        height: 104,
        borderRadius: radius.lg,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        backgroundColor: colors.primarySoft,
    },
    empty: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary },
    image: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    play: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
    duration: { position: 'absolute', right: 6, bottom: 6, fontSize: 11, fontWeight: '700', color: '#FFFFFF', backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 5, borderRadius: 4, overflow: 'hidden' },
    addText: { ...typography.caption, fontWeight: '700', color: colors.primary },
    side: { flex: 1, gap: 2 },
    status: { ...typography.bodyStrong, color: colors.text },
    hint: { ...typography.caption, color: colors.textMuted },
    upload: { gap: 6, paddingTop: spacing.xs },
    progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    track: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.primarySoft },
    cancel: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.border },
    fill: { height: '100%', borderRadius: 4, backgroundColor: colors.primary },
    uploadText: { ...typography.caption, color: colors.text, fontVariant: ['tabular-nums'] },
}));
