import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { NoticeBanner } from '@/components/ui/NoticeBanner';
import { SafeScreen } from '@/components/ui/SafeScreen';
import { authService } from '@/features/auth/services/authService';
import { BellButton } from '@/features/notifications/BellButton';
import { useAsyncData } from '@/hooks/useAsyncData';
import { foodVendorService } from '@/features/food/services/foodVendorService';
import { sellerOrderService } from '@/features/orders/services/sellerOrderService';
import { useAuthStore } from '@/store/authStore';
import { useBusinessStore } from '@/store/businessStore';
import { useNotificationStore } from '@/store/notificationStore';
import { colors } from '@/theme';

import { BUSINESS } from './businessConfig';
import { BusinessCard } from './BusinessCard';
import { OnboardingCard } from './OnboardingCard';
import { styles } from './HubScreen.styles';

const initialsOf = (s) => `${s?.first_name?.[0] ?? ''}${s?.last_name?.[0] ?? ''}`.toUpperCase() || '?';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function HubScreen() {
    const seller = useAuthStore((s) => s.seller);
    const loadSeller = useAuthStore((s) => s.loadSeller);
    const { status, storeEnabled, vendor, error, load } = useBusinessStore();
    const refreshUnread = useNotificationStore((s) => s.refresh);
    const [refreshing, setRefreshing] = useState(false);

    // Counts per business and the setup checklist.
    const { data: counts, reload: reloadCounts } = useAsyncData(async () => {
        const [toFulfil, newFood, onboarding] = await Promise.allSettled([
            storeEnabled ? sellerOrderService.count('awaiting_fulfillment') : Promise.resolve(null),
            vendor ? foodVendorService.listOrders({ status: 'paid', limit: 50, offset: 0 }).then((r) => r.items.length) : Promise.resolve(null),
            authService.onboarding(),
        ]);
        const val = (r) => (r.status === 'fulfilled' ? r.value : null);
        return { toFulfil: val(toFulfil), newFood: val(newFood), onboarding: val(onboarding) };
    }, [storeEnabled, vendor?.id]);

    // Re-check every time the hub comes back into view (e.g. after finishing setup).
    useFocusEffect(useCallback(() => {
        void load();
        void reloadCounts({ silent: true });
        void refreshUnread();
    }, [load, reloadCounts, refreshUnread]));

    const refresh = async () => {
        setRefreshing(true);
        await Promise.all([load(), loadSeller(), reloadCounts({ silent: true }), refreshUnread()]);
        setRefreshing(false);
    };

    const loading = status === 'idle' || status === 'loading';

    const approval = (ok, reason) => (ok ? { text: 'Approved', tone: 'success' } : reason ? { text: 'Not approved', tone: 'danger' } : { text: 'Under review', tone: 'warning' });
    const storeBadges = [approval(seller?.is_approved, seller?.rejection_reason)];
    const foodBadges = vendor ? [
        approval(vendor.is_approved, vendor.rejection_reason),
        vendor.is_open ? { text: 'Open', tone: 'success' } : { text: 'Closed', tone: 'neutral' },
    ] : [];

    return (<SafeScreen>
      <View style={styles.header}>
        <View style={styles.avatar}>
          {seller?.profile_image_url ? (<Image source={{ uri: seller.profile_image_url }} style={styles.avatarImage} contentFit="cover"/>) : (<Text style={styles.avatarText}>{initialsOf(seller)}</Text>)}
        </View>
        <View style={styles.headerText}>
          <Text style={styles.hello}>Welcome back</Text>
          <Text style={styles.name} numberOfLines={1}>{seller ? `${seller.first_name} ${seller.last_name}` : ' '}</Text>
        </View>
        <BellButton />
        <IconButton icon="person-outline" accessibilityLabel="Profile" onPress={() => router.push('/profile')}/>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]}/>}>
        <View style={styles.intro}>
          <Text style={styles.title}>Your businesses</Text>
          <Text style={styles.subtitle}>One account, two ways to sell. Pick where you want to work.</Text>
        </View>

        <OnboardingCard onboarding={counts?.onboarding} vendor={vendor} storeEnabled={storeEnabled}/>

        {status === 'error' && error ? <NoticeBanner message={`${error} Pull down to try again.`}/> : null}

        <BusinessCard config={BUSINESS.store} active={storeEnabled} loading={loading} title={storeEnabled ? seller?.brand_name : null} badges={storeBadges} highlight={counts?.toFulfil ? `${plural(counts.toFulfil, 'order')} to fulfil` : null} onPress={() => router.push(storeEnabled ? '/store' : '/setup/store')}/>

        <BusinessCard config={BUSINESS.food} active={!!vendor} loading={loading} title={vendor ? vendor.display_name : null} badges={foodBadges} highlight={counts?.newFood ? `${plural(counts.newFood, 'new order')}` : null} onPress={() => router.push(vendor ? '/food' : '/setup/food')}/>

      </ScrollView>
    </SafeScreen>);
}
