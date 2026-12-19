import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';

import { colors } from '@/theme';

import { styles } from './PresetPicker.styles';

/** Tap-to-pick chips from a Size/Color preset; colours show a swatch. */
export function PresetPicker({ preset, values, onChange, editable = true }) {
    const selected = new Set(values.map((v) => v.toLowerCase()));
    const toggle = (label) => {
        if (selected.has(label.toLowerCase())) onChange(values.filter((v) => v.toLowerCase() !== label.toLowerCase()));
        else onChange([...values, label]);
    };
    return (<View style={styles.wrapper}>
      {preset.sections.map((section, i) => (<View key={section.title ?? i} style={styles.section}>
          {section.title && preset.sections.length > 1 ? <Text style={styles.title}>{section.title.toUpperCase()}</Text> : null}
          <View style={styles.chips}>
            {section.values.map((v) => {
                const on = selected.has(v.label.toLowerCase());
                return (<Pressable key={v.label} accessibilityRole="button" accessibilityState={{ selected: on }} disabled={!editable} onPress={() => toggle(v.label)} style={[styles.chip, on && styles.chipOn]}>
                  {v.hex ? <View style={[styles.swatch, { backgroundColor: v.hex }]}/> : null}
                  <Text style={[styles.label, on && styles.labelOn]}>{v.label}</Text>
                  {on ? <Ionicons name="checkmark" size={14} color={colors.primary}/> : null}
                </Pressable>);
            })}
          </View>
        </View>))}
    </View>);
}
