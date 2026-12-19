import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, RefreshControl, Text, View } from 'react-native';

import { FormScroll } from '@/components/ui/FormScroll';
import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingView } from '@/components/ui/LoadingView';
import { NoticeBanner } from '@/components/ui/NoticeBanner';
import { SafeScreen } from '@/components/ui/SafeScreen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRefreshStore } from '@/store/refreshStore';
import { colors } from '@/theme';
import { getErrorMessage } from '@/utils/getErrorMessage';

import { DayLimitSheet } from '../components/DayLimitSheet';
import { ScheduleFields } from '../components/ScheduleFields';
import { foodItemCache } from '../foodCache';
import { foodVendorService } from '../services/foodVendorService';
import { dayLabel, schedulePayload, scheduleForm, soldOf, upcomingRows, validateScheduleForm } from '../utils/schedule';
import { styles } from './DishScheduleScreen.styles';

/** GET/PUT /food/vendor/items/{id}/schedule plus per-day limits. Save says so and goes back. */
export function DishScheduleScreen() {
    const { id } = useLocalSearchParams();
    const item = foodItemCache.get(id);
    const bumpFoodItems = useRefreshStore((s) => s.bumpFoodItems);
    const { data, loading, error, reload } = useAsyncData(() => foodVendorService.itemSchedule(id), [id]);
    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState(null);
    const [dayRow, setDayRow] = useState(null);
    const [daySaving, setDaySaving] = useState(false);
    const [dayError, setDayError] = useState(null);
    const [refreshing, setRefreshing] = useState(false);

    // Form starts from the server values; edits are kept until saved.
    const values = form ?? scheduleForm(data);

    const save = async () => {
        const invalid = validateScheduleForm(values);
        setSaveError(invalid);
        if (invalid) return;
        setSaving(true);
        try {
            await foodVendorService.saveItemSchedule(id, schedulePayload(values));
            bumpFoodItems();
            router.back();
            Alert.alert('Schedule saved');
        }
        catch (e) {
            setSaveError(getErrorMessage(e));
            setSaving(false);
        }
    };

    const saveDay = async (limits) => {
        setDaySaving(true);
        setDayError(null);
        try {
            await foodVendorService.setDayLimit(id, dayRow.day ?? dayRow.date, limits);
            setDayRow(null);
            await reload({ silent: true });
        }
        catch (e) {
            setDayError(getErrorMessage(e));
        }
        finally {
            setDaySaving(false);
        }
    };

    const refresh = async () => {
        setRefreshing(true);
        setForm(null);
        await reload({ silent: true });
        setRefreshing(false);
    };

    const header = <ScreenHeader title="Schedule & limits" subtitle={item?.name}/>;
    if (loading && !data) {
        return (<SafeScreen edges={['top', 'bottom']}>
        {header}
        <LoadingView />
      </SafeScreen>);
    }
    if (error && !data) {
        return (<SafeScreen edges={['top', 'bottom']}>
        {header}
        <ErrorState message={error} onRetry={() => reload()}/>
      </SafeScreen>);
    }

    const rows = upcomingRows(data);

    return (<SafeScreen edges={['top', 'bottom']}>
      {header}
      <View style={styles.flex}>
        <FormScroll contentContainerStyle={styles.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]}/>}>
          <NoticeBanner tone="info" message="Customers can order this dish for today, or plan it for another day (up to 7 days ahead, closing at midnight). Blank limits mean no limit."/>

          <ScheduleFields values={values} onChange={setForm} disabled={saving}/>

          <ErrorMessage message={saveError}/>
          <Button title="Save schedule" onPress={save} loading={saving} disabled={!form}/>

          <View style={styles.section}>
            <Text style={styles.cardTitle}>Upcoming days</Text>
            {rows.length ? rows.map((r) => (<Pressable key={r.day ?? r.date} accessibilityRole="button" onPress={() => {
                    setDayError(null);
                    setDayRow(r);
                }} style={styles.dayRow}>
                <Text style={styles.dayName}>{dayLabel(r.day ?? r.date)}</Text>
                <View style={styles.dayStats}>
                  <Text style={styles.dayStat}>{`Planned ${soldOf(r.preorder_sold, r.preorder_quantity)}`}</Text>
                  <Text style={styles.dayStat}>{`Same-day ${soldOf(r.sameday_sold, r.sameday_quantity)}`}</Text>
                </View>
                <Text style={styles.change}>Change</Text>
              </Pressable>)) : (<Text style={styles.hint}>Days this dish is sold show here with what’s been ordered.</Text>)}
          </View>
        </FormScroll>
      </View>
      <DayLimitSheet key={dayRow ? dayRow.day ?? dayRow.date : 'none'} row={dayRow} onClose={() => setDayRow(null)} onSubmit={saveDay} submitting={daySaving} error={dayError}/>
    </SafeScreen>);
}
