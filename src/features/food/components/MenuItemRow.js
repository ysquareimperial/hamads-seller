import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, Switch, Text, View } from 'react-native';

import { colors } from '@/theme';
import { share, sharePayload } from '@/features/share/shareService';
import { useBusinessStore } from '@/store/businessStore';
import { formatNaira } from '@/utils/format';

import { scheduleSummary } from '../utils/schedule';

import { styles } from './MenuItemRow.styles';

export function MenuItemRow({ item, categoryLabel, onPress, onToggle, toggling = false }) {
    const shopName = useBusinessStore((s) => s.vendor?.display_name);
    return (<Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.card, !item.is_available && styles.unavailable, pressed && styles.pressed]}>
      <View style={styles.thumb}>
        {(item.image_urls?.[0] ?? item.image_url) ? (<Image source={{ uri: item.image_urls?.[0] ?? item.image_url }} style={styles.image} contentFit="cover" transition={150}/>) : (<Ionicons name="fast-food-outline" size={24} color={colors.disabled}/>)}
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
        <Text style={styles.price}>{formatNaira(item.price)}</Text>
        <Text style={styles.meta} numberOfLines={1}>
          {[categoryLabel, item.prep_minutes ? `${item.prep_minutes} min` : null, scheduleSummary(item), item.option_groups?.length ? `${item.option_groups.length} option${item.option_groups.length === 1 ? '' : 's'}` : null, item.is_available ? (item.sells_today === false ? 'Not sold today' : null) : 'Unavailable'].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <View style={styles.actions}>
        <Switch accessibilityLabel={`${item.name} available`} value={item.is_available} onValueChange={onToggle} disabled={toggling} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.surface}/>
        <Pressable accessibilityRole="button" accessibilityLabel={`Share ${item.name}`} hitSlop={8} onPress={() => share(sharePayload.dish(item, shopName))}>
          <Ionicons name="share-social-outline" size={18} color={colors.primary}/>
        </Pressable>
      </View>
    </Pressable>);
}
