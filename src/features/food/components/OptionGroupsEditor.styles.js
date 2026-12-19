import { StyleSheet } from '@/theme/themedStyleSheet';
import { colors, spacing, typography } from '@/theme';

export const styles = StyleSheet.create(() => ({
    cardTitle: { ...typography.section, color: colors.text },
    label: { ...typography.label, color: colors.textMuted },
    hint: { ...typography.caption, color: colors.textMuted },
    groupHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    groupIndex: { ...typography.section, color: colors.text, flex: 1 },
    rulesRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    switchText: { flex: 1, gap: 2 },
    ruleLabel: { ...typography.bodyStrong, color: colors.text },
    maxRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    maxInput: { width: 80, marginLeft: 'auto' },
    choice: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    choiceName: { flex: 1 },
    choicePrice: { width: 104 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
}));
