import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';

import { TextField } from '@/components/ui/TextField';
import { colors } from '@/theme';

import { useOptionPresets } from '../hooks/useOptionPresets';
import { presetFor } from '../utils/optionPresets';
import { MAX_OPTIONS } from '../utils/variants';
import { PresetPicker } from './PresetPicker';
import { styles } from './OptionsEditor.styles';
import { ValuesInput } from './ValuesInput';

const NAME_PLACEHOLDERS = ['e.g. Size', 'e.g. Color', 'e.g. Material'];
const VALUES_PLACEHOLDER = 'Type a value, e.g. Cotton';
/**
 * options: [{ name, values: [] }]. `namesLocked` once a product already has variants on the server
 * (the API only sets option names on a plain product); values can still be added.
 */
export function OptionsEditor({ options, onChange, namesLocked = false, editable = true, error }) {
    const presets = useOptionPresets();
    const quickNames = Object.values(presets).map((p) => p.name).filter((n) => !options.some((o) => presetFor(presets, o.name)?.name === n));
    const update = (i, patch) => onChange(options.map((o, idx) => (idx === i ? { ...o, ...patch } : o)));
    const remove = (i) => onChange(options.filter((_, idx) => idx !== i));
    return (<View style={styles.wrapper}>
      {options.map((opt, i) => (<View key={i} style={styles.option}>
          <View style={styles.optionTop}>
            <View style={styles.flex}>
              <TextField label={`Option ${i + 1}`} placeholder={NAME_PLACEHOLDERS[i]} autoCapitalize="words" maxLength={40} value={opt.name} onChangeText={(name) => update(i, { name })} editable={editable && !namesLocked}/>
            </View>
            {!namesLocked && options.length > 1 ? (<Pressable accessibilityRole="button" accessibilityLabel={`Remove option ${i + 1}`} onPress={() => remove(i)} hitSlop={8} style={styles.remove}>
                <Ionicons name="trash-outline" size={18} color={colors.danger}/>
              </Pressable>) : null}
          </View>
          {!namesLocked && !opt.name.trim() && quickNames.length ? (<View style={styles.quick}>
              <Text style={styles.hint}>Quick pick:</Text>
              {quickNames.map((n) => (<Pressable key={n} accessibilityRole="button" onPress={() => update(i, { name: n })} style={styles.quickChip}>
                  <Text style={styles.quickText}>{n}</Text>
                </Pressable>))}
            </View>) : null}
          <Text style={styles.label}>{presetFor(presets, opt.name) ? 'VALUES · TAP TO PICK' : 'VALUES · TYPE ONE, THEN COMMA, SPACE OR ENTER'}</Text>
          {presetFor(presets, opt.name) ? (<>
              {/* Size and Color only accept these values (server rule), so there is no free typing. */}
              <PresetPicker preset={presetFor(presets, opt.name)} values={opt.values} onChange={(values) => update(i, { values })} editable={editable}/>
              <Text style={styles.hint}>{opt.values.length ? `${opt.values.length} picked: ${opt.values.join(', ')}` : 'Tap the values you sell. Tap again to remove.'}</Text>
            </>) : (<ValuesInput values={opt.values} onChange={(values) => update(i, { values })} placeholder={VALUES_PLACEHOLDER} editable={editable}/>)}
        </View>))}
      {!namesLocked && options.length < MAX_OPTIONS ? (<Pressable accessibilityRole="button" onPress={() => onChange([...options, { name: '', values: [] }])} style={styles.add}>
          <Ionicons name="add-circle-outline" size={18} color={colors.primary}/>
          <Text style={styles.addText}>Add another option</Text>
        </Pressable>) : null}
      {namesLocked ? <Text style={styles.hint}>Option names are fixed once variants exist. You can still add or remove values.</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>);
}
