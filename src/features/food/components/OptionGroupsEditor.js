import { Ionicons } from '@expo/vector-icons';
import { Pressable, Switch, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { IconButton } from '@/components/ui/IconButton';
import { TextField } from '@/components/ui/TextField';
import { colors } from '@/theme';
import { formatNaira } from '@/utils/format';

import { blankChoice, GROUP_TEMPLATES, groupFromTemplate, MAX_CHOICES, MAX_GROUPS } from '../utils/dishOptions';
import { styles } from './OptionGroupsEditor.styles';

const money = (t) => t.replace(/[^\d.]/g, '');

/**
 * Editor for a dish's questions (Protein: Beef / Chicken +₦300, Drink, Extras…).
 * groups: form rows from dishOptions.toForm / groupFromTemplate; onChange(nextGroups).
 * onToggleChoice(group, choice, available): optional — lets saved choices switch instantly;
 * without it the switch just edits the form. switchingId = choice id being switched.
 */
export function OptionGroupsEditor({ groups, onChange, errors = {}, basePrice, onToggleChoice, switchingId, disabled = false }) {
    const updateGroup = (gKey, patch) => onChange(groups.map((g) => (g.key === gKey ? { ...g, ...patch } : g)));
    const updateChoice = (gKey, cKey, patch) => onChange(groups.map((g) => (g.key === gKey ? { ...g, choices: g.choices.map((c) => (c.key === cKey ? { ...c, ...patch } : c)) } : g)));
    const toggle = (g, c, available) => {
        if (onToggleChoice && c.id) onToggleChoice(g, c, available);
        else updateChoice(g.key, c.key, { available });
    };
    const base = Number(basePrice);

    return (<>
      {groups.map((g, gi) => (<Card key={g.key}>
          <View style={styles.groupHead}>
            <Text style={styles.groupIndex}>{g.name.trim() || `Option ${gi + 1}`}</Text>
            <IconButton icon="trash-outline" accessibilityLabel={`Remove ${g.name || 'option'}`} onPress={() => onChange(groups.filter((x) => x.key !== g.key))} disabled={disabled}/>
          </View>
          <TextField label="Question" placeholder="e.g. Protein, Drink, Extras" autoCapitalize="words" maxLength={60} value={g.name} onChangeText={(name) => updateGroup(g.key, { name })} editable={!disabled}/>

          <View style={styles.rulesRow}>
            <View style={styles.switchText}>
              <Text style={styles.ruleLabel}>Customer must choose</Text>
              <Text style={styles.hint}>{g.required ? 'Required: at least 1 pick.' : 'Optional: they can skip it.'}</Text>
            </View>
            <Switch accessibilityLabel="Required" value={g.required} onValueChange={(required) => updateGroup(g.key, { required })} disabled={disabled} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.surface}/>
          </View>
          <View style={styles.maxRow}>
            <Text style={styles.ruleLabel}>Max picks</Text>
            <View style={styles.maxInput}>
              <TextField label={null} accessibilityLabel="Max picks" placeholder="1" keyboardType="number-pad" maxLength={2} value={g.max} onChangeText={(t) => updateGroup(g.key, { max: t.replace(/\D/g, '') })} editable={!disabled}/>
            </View>
          </View>

          <Text style={styles.label}>CHOICES · EXTRA PRICE · IN STOCK</Text>
          {g.choices.map((c) => (<View key={c.key} style={styles.choice}>
              <View style={styles.choiceName}>
                <TextField label={null} accessibilityLabel="Choice name" placeholder="e.g. Chicken" autoCapitalize="words" maxLength={60} value={c.name} onChangeText={(name) => updateChoice(g.key, c.key, { name })} editable={!disabled}/>
              </View>
              <View style={styles.choicePrice}>
                <TextField label={null} accessibilityLabel="Extra price" prefix="+₦" placeholder="0" keyboardType="decimal-pad" value={c.price} onChangeText={(t) => updateChoice(g.key, c.key, { price: money(t) })} editable={!disabled}/>
              </View>
              <Switch accessibilityLabel={`${c.name || 'Choice'} in stock`} value={c.available} disabled={disabled || (!!c.id && switchingId === c.id)} onValueChange={(v) => toggle(g, c, v)} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.surface}/>
              <Pressable accessibilityRole="button" accessibilityLabel="Remove choice" hitSlop={8} onPress={() => updateGroup(g.key, { choices: g.choices.filter((x) => x.key !== c.key) })} disabled={disabled || g.choices.length <= 1}>
                <Ionicons name="close-circle" size={22} color={g.choices.length <= 1 ? colors.border : colors.textMuted}/>
              </Pressable>
            </View>))}
          {g.choices.length < MAX_CHOICES ? (<Button title="Add choice" variant="secondary" icon="add" compact onPress={() => updateGroup(g.key, { choices: [...g.choices, blankChoice()] })} disabled={disabled}/>) : null}
          {Number.isFinite(base) && base > 0 ? (<Text style={styles.hint}>{`Customers pay ${formatNaira(base)} + the extras they pick. Switch a choice off when it runs out.`}</Text>) : null}
          <ErrorMessage message={errors[g.key]}/>
        </Card>))}

      {groups.length < MAX_GROUPS ? (<Card>
          <Text style={styles.cardTitle}>{groups.length ? 'Add another option' : 'Options (protein, drink, extras…)'}</Text>
          {!groups.length ? <Text style={styles.hint}>Questions customers answer when they add this dish. Skip if it’s sold as it is.</Text> : null}
          <View style={styles.chips}>
            {GROUP_TEMPLATES.map((t) => (<Chip key={t.label} label={`+ ${t.label}`} onPress={() => !disabled && onChange([...groups, groupFromTemplate(t)])}/>))}
            <Chip label="+ Custom" onPress={() => !disabled && onChange([...groups, groupFromTemplate(null)])}/>
          </View>
        </Card>) : null}
    </>);
}
