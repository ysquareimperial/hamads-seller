import { Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { TextField } from '@/components/ui/TextField';

import { AVAILABILITY_MODES, dayLabel, NEXT_DAYS, WEEKDAYS } from '../utils/schedule';
import { styles } from './ScheduleFields.styles';

const digitsOnly = (t) => t.replace(/\D/g, '');

/** "Sold on" + daily limits for a dish. values from scheduleForm(); onChange(nextValues). */
export function ScheduleFields({ values, onChange, disabled = false }) {
    const update = (patch) => onChange({ ...values, ...patch });
    const toggleWeekday = (d) => update({ weekdays: values.weekdays.includes(d) ? values.weekdays.filter((x) => x !== d) : [...values.weekdays, d].sort() });
    const toggleDate = (day) => {
        const next = { ...values.dates };
        if (day in next) delete next[day];
        else next[day] = '';
        update({ dates: next });
    };

    return (<>
      <Card>
        <Text style={styles.cardTitle}>When it’s sold</Text>
        <SegmentedControl label="Sold on" options={AVAILABILITY_MODES} value={values.mode} onChange={(mode) => update({ mode })}/>

        {values.mode === 'weekdays' ? (<View style={styles.chips}>
            {WEEKDAYS.map((label, d) => (<Chip key={label} label={label} selected={values.weekdays.includes(d)} onPress={() => !disabled && toggleWeekday(d)}/>))}
          </View>) : null}

        {values.mode === 'dates' ? (<>
            <Text style={styles.label}>TAP THE DATES IT’S SOLD</Text>
            <View style={styles.chips}>
              {NEXT_DAYS.map((day) => (<Chip key={day} label={dayLabel(day)} selected={day in values.dates} onPress={() => !disabled && toggleDate(day)}/>))}
            </View>
            {Object.keys(values.dates).sort().map((day) => (<View key={day} style={styles.dateRow}>
                <Text style={styles.dateLabel}>{dayLabel(day)}</Text>
                <View style={styles.dateInput}>
                  <TextField label="Planned limit" placeholder="Usual" keyboardType="number-pad" value={values.dates[day]} onChangeText={(t) => update({ dates: { ...values.dates, [day]: digitsOnly(t) } })} editable={!disabled}/>
                </View>
              </View>))}
          </>) : null}
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Daily limits</Text>
        <View style={styles.row}>
          <View style={styles.rowItem}>
            <TextField label="Planned orders / day" placeholder="No limit" keyboardType="number-pad" value={values.pre} onChangeText={(t) => update({ pre: digitsOnly(t) })} editable={!disabled}/>
          </View>
          <View style={styles.rowItem}>
            <TextField label="Same-day orders / day" placeholder="No limit" keyboardType="number-pad" value={values.same} onChangeText={(t) => update({ same: digitsOnly(t) })} editable={!disabled}/>
          </View>
        </View>
        <Text style={styles.hint}>Planned = ordered in advance for that day (up to 7 days ahead). Same-day = ordered on the day. Blank = no limit.</Text>
      </Card>
    </>);
}
