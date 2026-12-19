import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { colors } from '@/theme';
import { formatMinor } from '@/utils/format';

import { paymentsService } from '../services/paymentsService';
import { styles } from './PaymentsCard.styles';

/** Dashboard call-to-action: wallet balance at a glance, tap for wallet, bank account and payouts. */
export function PaymentsCard() {
    const [wallet, setWallet] = useState(null);
    useFocusEffect(useCallback(() => {
        let active = true;
        paymentsService.wallet().then((w) => active && setWallet(w)).catch(() => { });
        return () => {
            active = false;
        };
    }, []));

    return (<Pressable accessibilityRole="button" accessibilityLabel="Open payments" onPress={() => router.push('/payments')} style={styles.card}>
      <View style={styles.icon}>
        <Ionicons name="wallet" size={24} color={colors.textOnPrimary}/>
      </View>
      <View style={styles.text}>
        <Text style={styles.label}>Available balance</Text>
        <Text style={styles.value}>{wallet ? formatMinor(wallet.available_minor) : '—'}</Text>
        {wallet?.pending_minor ? <Text style={styles.hint}>{`${formatMinor(wallet.pending_minor)} on the way`}</Text> : <Text style={styles.hint}>Wallet, bank account & payouts</Text>}
      </View>
      <View style={styles.cta}>
        <Text style={styles.ctaText}>Payments</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textOnPrimary}/>
      </View>
    </Pressable>);
}
