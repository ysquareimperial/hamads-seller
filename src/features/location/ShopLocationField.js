import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { colors } from '@/theme';

import { MapPickerModal } from './MapPickerModal';
import { styles } from './ShopLocationField.styles';

/**
 * "Pin on map" row for a shop's pickup point. value = { latitude, longitude } (nulls when not set).
 * onChange({ latitude, longitude, address, lga }) — address/lga come from the map's address lookup.
 */
export function ShopLocationField({ value, onChange, error, disabled }) {
    const [open, setOpen] = useState(false);
    const pinned = value?.latitude != null && value?.longitude != null;
    return (<View style={styles.wrapper}>
      <Pressable accessibilityRole="button" onPress={() => setOpen(true)} disabled={disabled} style={[styles.row, pinned && styles.rowPinned, error && !pinned && styles.rowError]}>
        <Ionicons name={pinned ? 'location' : 'map-outline'} size={20} color={pinned ? colors.success : colors.primary}/>
        <View style={styles.text}>
          <Text style={[styles.title, pinned && styles.titlePinned]}>{pinned ? 'Shop pinned on map' : 'Pin your shop on the map'}</Text>
          <Text style={styles.hint}>{pinned ? `${value.latitude}, ${value.longitude} · Tap to change` : 'Helps riders find you. Kano State only.'}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted}/>
      </Pressable>
      {error && !pinned ? <Text style={styles.error}>{error}</Text> : null}
      {open ? (<MapPickerModal visible value={value} onClose={() => setOpen(false)} onConfirm={(picked) => {
                setOpen(false);
                onChange(picked);
            }}/>) : null}
    </View>);
}
