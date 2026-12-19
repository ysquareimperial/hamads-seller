import { StyleSheet } from '@/theme/themedStyleSheet';
import { colors, radius, spacing, typography } from '@/theme';

export const styles = StyleSheet.create(() => ({
    root: { flex: 1, backgroundColor: colors.background },
    map: { flex: 1 },
    pinWrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
    // lift the icon so its tip, not its middle, marks the centre
    pin: { marginBottom: 44 },
    top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingHorizontal: spacing.lg },
    roundButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, marginTop: spacing.sm },
    searchCol: { flex: 1, marginTop: spacing.sm, gap: spacing.xs },
    searchBox: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, height: 44, paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
    searchInput: { flex: 1, ...typography.body, color: colors.text, paddingVertical: 0 },
    subtitle: { ...typography.caption, color: colors.text, alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.sm, backgroundColor: colors.surface, overflow: 'hidden' },
    results: { borderRadius: radius.md, backgroundColor: colors.surface, overflow: 'hidden' },
    result: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
    resultText: { flex: 1, ...typography.body, color: colors.text },
    noResults: { ...typography.caption, color: colors.textMuted, padding: spacing.md },
    sheet: { padding: spacing.lg, gap: spacing.md, backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
    meButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.primarySoft },
    meText: { ...typography.caption, fontWeight: '600', color: colors.primary },
    addressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    addressText: { flex: 1, gap: 2 },
    address: { ...typography.bodyStrong, color: colors.text },
    coords: { ...typography.caption, color: colors.textMuted },
    error: { ...typography.caption, color: colors.danger },
}));
