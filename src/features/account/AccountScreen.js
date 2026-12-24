import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useSegments } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { LoadingView } from '@/components/ui/LoadingView';
import { SafeScreen } from '@/components/ui/SafeScreen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { BUSINESS } from '@/features/business/businessConfig';
import { share, sharePayload } from '@/features/share/shareService';
import { shareStore } from '@/features/username/username';
import { useAuthStore } from '@/store/authStore';
import { useBusinessStore } from '@/store/businessStore';
import { colors } from '@/theme';

import { styles } from './AccountScreen.styles';

const initialsOf = (s) => `${s.first_name?.[0] ?? ''}${s.last_name?.[0] ?? ''}`.toUpperCase() || '?';

function MenuRow({ icon, label, hint, onPress, right, border }) {
    return (<Pressable accessibilityRole="button" onPress={onPress} style={[styles.row, border && styles.rowBorder]}>
      <View style={styles.iconTile}>
        <Ionicons name={icon} size={20} color={colors.primary}/>
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint} numberOfLines={1}>{hint}</Text> : null}
      </View>
      {right ?? <Ionicons name="chevron-forward" size={18} color={colors.disabled}/>}
    </Pressable>);
}

/** Shared Account tab for both the Online Store and the Food Shop. */
export function AccountScreen() {
    const segments = useSegments();
    const inFood = segments.includes('food');
    const seller = useAuthStore((s) => s.seller);
    const loadSeller = useAuthStore((s) => s.loadSeller);
        const vendor = useBusinessStore((s) => s.vendor);
    const loadBusiness = useBusinessStore((s) => s.load);
    const [refreshing, setRefreshing] = useState(false);

    const refresh = async () => {
        setRefreshing(true);
        await Promise.all([loadSeller(), loadBusiness()]);
        setRefreshing(false);
    };

    return (<SafeScreen>
      <ScreenHeader title="Account" subtitle={inFood ? BUSINESS.food.name : BUSINESS.store.name} showBack={false}/>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]}/>}>
        {!seller ? (<LoadingView />) : (<Pressable accessibilityRole="button" onPress={() => router.push('/profile')} style={styles.hero}>
            <View style={styles.avatar}>
              {seller.profile_image_url ? (<Image source={{ uri: seller.profile_image_url }} style={styles.avatarImage} contentFit="cover"/>) : (<Text style={styles.avatarText}>{initialsOf(seller)}</Text>)}
            </View>
            <View style={styles.heroText}>
              <Text style={styles.brand} numberOfLines={1}>{inFood && vendor ? vendor.display_name : seller.brand_name}</Text>
              <Text style={styles.name} numberOfLines={1}>{`${seller.first_name} ${seller.last_name}`}</Text>
              <View style={styles.badges}>
                {inFood && vendor ? (<StatusBadge tone={vendor.is_approved ? 'success' : 'warning'} text={vendor.is_approved ? 'Shop approved' : 'Shop under review'}/>) : (<StatusBadge tone={seller.is_approved ? 'success' : 'warning'} text={seller.is_approved ? 'Approved seller' : 'Under review'}/>)}
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.disabled}/>
          </Pressable>)}

        <View style={styles.menu}>
          <MenuRow icon="person-circle-outline" label="Edit profile" hint="Name, photo, brand, address" onPress={() => router.push('/profile')}/>
          {inFood ? (<MenuRow border icon="settings-outline" label="Shop settings" hint="Name, pickup location, prep time" onPress={() => router.push('/food/settings')}/>) : (<>
              <MenuRow border icon="cube-outline" label="Handover" hint="Get paid orders to the Hamads warehouse" onPress={() => router.push('/store/pickups')}/>
            </>)}
          <MenuRow border icon="wallet-outline" label="Payments" hint="Wallet, bank account, payouts" onPress={() => router.push('/payments')}/>
          {inFood && vendor ? (<MenuRow border icon="share-social-outline" label="Share your shop" hint="Picture card, link, WhatsApp, Instagram…" onPress={() => share(sharePayload.vendor(vendor))}/>) : seller?.username ? (<MenuRow border icon="share-social-outline" label="Share your store" hint="Picture card, link, WhatsApp, Instagram…" onPress={() => shareStore(seller.username, seller.brand_name)}/>) : null}
          <MenuRow border icon="eye-outline" label="Preview your public store" hint={seller?.username ? `@${seller.username}` : undefined} onPress={() => router.push('/store-preview')}/>
          <MenuRow border icon="swap-horizontal" label="All businesses" onPress={() => router.dismissTo('/')}/>
          <MenuRow border icon="help-buoy-outline" label="Help & support" hint="Live chat, email, phone" onPress={() => router.push('/support')}/>
          <MenuRow border icon="cog-outline" label="Settings" hint={inFood ? 'Password, appearance' : 'Password, appearance, handover'} onPress={() => router.push('/settings')}/>
        </View>

      </ScrollView>
    </SafeScreen>);
}
