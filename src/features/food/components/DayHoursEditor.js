import { Pressable, Switch, Text, View } from 'react-native';

import { SelectField } from '@/components/ui/SelectField';
import { colors } from '@/theme';

import { hourLabel, WEEKDAYS } from '../utils/schedule';
import { styles } from './DayHoursEditor.styles';

const hours = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => ({ value: from + i, label: hourLabel(from + i) }));
const START = hours(6, 22);
const END = hours(7, 23);

/** VendorOut.days (all seven) -> [{ closed, start, end }] by weekday (0 = Mon); null hours = usual. */
export const daysFromVendor = (days = []) => WEEKDAYS.map((_, weekday) => {
    const d = days.find((x) => x.weekday === weekday);
    return { closed: !!d?.closed, start: d?.start_hour ?? null, end: d?.end_hour ?? null };
});

/** Form -> ScheduleSettings.days. A day matching the usual hours is sent without its own hours. */
export const daysPayload = (days, usualStart, usualEnd) => days.map((d, weekday) => {
    const own = !d.closed && d.start !== null && d.end !== null && (d.start !== usualStart || d.end !== usualEnd);
    return { weekday, closed: d.closed, start_hour: own ? d.start : null, end_hour: own ? d.end : null };
});

export const daysError = (days) => (days.some((d) => !d.closed && d.start !== null && (d.end === null || d.end <= d.start)) ? 'On each day with its own hours, closing must be after opening.' : null);

/**
 * Open/closed per weekday, and optional own hours for a day (otherwise the usual hours).
 * days: from daysFromVendor; onChange(nextDays).
 */
export function DayHoursEditor({ days, onChange, usualStart, usualEnd, disabled }) {
    const update = (i, patch) => onChange(days.map((d, j) => (j === i ? { ...d, ...patch } : d)));
    const usual = usualStart !== null && usualEnd !== null ? `${hourLabel(usualStart)}–${hourLabel(usualEnd)}` : 'Usual hours';
    return (<View style={styles.list}>
      {days.map((d, i) => {
            const own = d.start !== null;
            return (<View key={WEEKDAYS[i]} style={[styles.day, i > 0 && styles.border]}>
            <View style={styles.head}>
              <Text style={styles.name}>{WEEKDAYS[i]}</Text>
              <Text style={[styles.summary, d.closed && styles.closed]}>{d.closed ? 'Closed' : own && d.end !== null ? `${hourLabel(d.start)}–${hourLabel(d.end)}` : usual}</Text>
              {!d.closed ? (<Pressable accessibilityRole="button" hitSlop={8} disabled={disabled} onPress={() => update(i, own ? { start: null, end: null } : { start: usualStart ?? 10, end: usualEnd ?? 20 })}>
                  <Text style={styles.link}>{own ? 'Use usual' : 'Change'}</Text>
                </Pressable>) : null}
              <Switch accessibilityLabel={`${WEEKDAYS[i]} open`} value={!d.closed} disabled={disabled} onValueChange={(open) => update(i, { closed: !open })} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.surface}/>
            </View>
            {!d.closed && own ? (<View style={styles.row}>
                <View style={styles.rowItem}>
                  <SelectField label="Opens" options={START} value={d.start} onChange={(v) => update(i, { start: v })} disabled={disabled}/>
                </View>
                <View style={styles.rowItem}>
                  <SelectField label="Closes" options={END} value={d.end} onChange={(v) => update(i, { end: v })} disabled={disabled}/>
                </View>
              </View>) : null}
          </View>);
        })}
    </View>);
}
