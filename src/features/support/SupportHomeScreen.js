import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Alert, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { SafeScreen } from '@/components/ui/SafeScreen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_DISPLAY, TAWK_PROPERTY_ID, TAWK_WIDGET_ID } from '@/config';
import { useSupportStore } from '@/store/supportStore';
import { colors } from '@/theme';

import { styles } from './SupportHomeScreen.styles';

const ICON = require('../../../assets/images/icon.png');

const open = (url, fallback) => Linking.openURL(url).catch(() => Alert.alert('Can’t open this here', fallback));

function ContactCard({ icon, title, value, hint, onPress, badge }) {
    return (<Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${value}`} onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
      <View style={styles.iconTile}>
        <Ionicons name={icon} size={22} color={colors.primary}/>
        {badge ? <View style={styles.badge}/> : null}
      </View>
      <View style={styles.cardText}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardValue} numberOfLines={1}>{value}</Text>
        {hint ? <Text style={styles.cardHint}>{hint}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.disabled}/>
    </Pressable>);
}

/** Help & support: email, phone and live chat with the Hamads team. */
export function SupportHomeScreen() {
    const chatUnavailable = useSupportStore((s) => s.unavailable);
    const chatUnread = useSupportStore((s) => s.unread);
    const openChat = useSupportStore((s) => s.open);

    const startChat = () => (Platform.OS === 'web'
        ? open(`https://tawk.to/chat/${TAWK_PROPERTY_ID}/${TAWK_WIDGET_ID}`, 'Please try again later.')
        : openChat());

    return (<SafeScreen edges={['top', 'bottom']}>
      <ScreenHeader title="Help & support"/>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Image source={ICON} style={styles.logo} contentFit="contain" accessibilityIgnoresInvertColors/>
          <Text style={styles.heroTitle}>How can we help?</Text>
          <Text style={styles.heroText}>Reach the Hamads team about orders, payouts, your shop or your account.</Text>
        </View>

        {!chatUnavailable ? (<ContactCard icon="chatbubbles-outline" title="Live chat" value={chatUnread ? 'New reply from support' : 'Chat with us now'} hint="Fastest way to get help" onPress={startChat} badge={chatUnread}/>) : null}
        <ContactCard icon="mail-outline" title="Email" value={SUPPORT_EMAIL} onPress={() => open(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Hamads Seller support')}`, `Email us at ${SUPPORT_EMAIL}`)}/>
        <ContactCard icon="call-outline" title="Phone" value={SUPPORT_PHONE_DISPLAY} onPress={() => open(`tel:${SUPPORT_PHONE}`, `Call us on ${SUPPORT_PHONE_DISPLAY}`)}/>
      </ScrollView>
    </SafeScreen>);
}
