import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { AppearanceSetting } from '@/components/ui/AppearanceSetting';
import { Card } from '@/components/ui/Card';
import { SafeScreen } from '@/components/ui/SafeScreen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAuthStore } from '@/store/authStore';
import { useBusinessStore } from '@/store/businessStore';
import { colors } from '@/theme';

import { styles } from './AccountScreen.styles';

function Row({ icon, label, hint, onPress, border }) {
    return (<Pressable accessibilityRole="button" onPress={onPress} style={[styles.row, border && styles.rowBorder]}>
      <View style={styles.iconTile}>
        <Ionicons name={icon} size={20} color={colors.primary}/>
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint} numberOfLines={1}>{hint}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.disabled}/>
    </Pressable>);
}

/** Settings for both businesses: password, handover method (Online Store only), appearance, log out. */
export function SettingsScreen() {
    const storeEnabled = useBusinessStore((s) => s.storeEnabled);
    const logout = useAuthStore((s) => s.logout);
    const [loggingOut, setLoggingOut] = useState(false);

    const confirmLogout = () => {
        Alert.alert('Log out?', 'This logs you out of both your Online Store and Food Shop.', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Log out',
                style: 'destructive',
                onPress: async () => {
                    setLoggingOut(true);
                    try {
                        await logout();
                    }
                    finally {
                        setLoggingOut(false);
                    }
                },
            },
        ]);
    };
    return (<SafeScreen edges={['top', 'bottom']}>
      <ScreenHeader title="Settings"/>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.menu}>
          <Row icon="lock-closed-outline" label="Change password" onPress={() => router.push('/profile/password')}/>
          {storeEnabled ? (<Row border icon="bicycle-outline" label="Handover setting" hint="Rider pickup or drop-off" onPress={() => router.push('/store/handover')}/>) : null}
        </View>
        <Card>
          <AppearanceSetting />
        </Card>
        <Pressable accessibilityRole="button" disabled={loggingOut} onPress={confirmLogout} style={styles.logout}>
          {loggingOut ? <ActivityIndicator color={colors.danger}/> : <Ionicons name="log-out-outline" size={20} color={colors.danger}/>}
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>
      </ScrollView>
    </SafeScreen>);
}
