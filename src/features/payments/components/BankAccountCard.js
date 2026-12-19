import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, Switch, Text, View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { colors } from '@/theme';

import { accountStatus } from '../paymentStatus';
import { styles } from './BankAccountCard.styles';

/**
 * One payout account. With several accounts, the "Default" switch picks where payouts go.
 * onEdit / onDelete show the pencil and bin when given; onPress makes the whole card a link.
 */
export function BankAccountCard({ account, onPress, showDefaultSwitch, onMakeDefault, onEdit, onDelete, busy = false }) {
    const status = accountStatus(account.status);
    return (<Pressable accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} disabled={!onPress} style={styles.card}>
      <View style={styles.row}>
        <View style={styles.icon}>
          <Ionicons name="business-outline" size={20} color={colors.primary}/>
        </View>
        <View style={styles.body}>
          <Text style={styles.bank} numberOfLines={1}>{`${account.bank_name ?? 'Bank account'} ••••${account.account_number_last4}`}</Text>
          <Text style={styles.name} numberOfLines={1}>{account.account_name}</Text>
          <View style={styles.badges}>
            <StatusBadge text={status.text} tone={status.tone}/>
            {account.is_default ? <StatusBadge text="Default" tone="primary"/> : null}
          </View>
        </View>
        {onEdit ? <IconButton icon="create-outline" accessibilityLabel="Edit account" onPress={onEdit} disabled={busy}/> : null}
        {onDelete ? <IconButton icon="trash-outline" accessibilityLabel="Delete account" onPress={onDelete} disabled={busy}/> : null}
        {onPress ? <Ionicons name="chevron-forward" size={18} color={colors.disabled}/> : null}
      </View>
      {showDefaultSwitch ? (<View style={styles.defaultRow}>
          <Text style={styles.defaultLabel}>{account.is_default ? 'Payouts go to this account' : 'Make default for payouts'}</Text>
          {busy ? <ActivityIndicator size="small" color={colors.primary}/> : (<Switch accessibilityLabel="Default account" value={!!account.is_default} disabled={account.is_default} onValueChange={(on) => on && onMakeDefault?.()} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.surface}/>)}
        </View>) : null}
    </Pressable>);
}
