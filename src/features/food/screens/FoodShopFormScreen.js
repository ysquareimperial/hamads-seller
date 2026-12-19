import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { FOOTER_OFFSET, FormFooter } from '@/components/ui/FormFooter';
import { FormScroll } from '@/components/ui/FormScroll';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { NoticeBanner } from '@/components/ui/NoticeBanner';
import { SafeScreen } from '@/components/ui/SafeScreen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { FOOD_PREP_MAX, FOOD_PREP_MIN } from '@/config';
import { useRegistrationStore } from '@/features/auth/registrationStore';
import { BUSINESS } from '@/features/business/businessConfig';
import { ShopLocationField } from '@/features/location/ShopLocationField';
import { useAuthStore } from '@/store/authStore';
import { useBusinessStore } from '@/store/businessStore';
import { colors } from '@/theme';
import { getErrorMessage } from '@/utils/getErrorMessage';

import { foodVendorService } from '../services/foodVendorService';
import { DayHoursEditor, daysError, daysFromVendor, daysPayload } from '../components/DayHoursEditor';
import { hourLabel } from '../utils/schedule';
import { styles } from './FoodShopFormScreen.styles';

const POINTS = [
    { icon: 'git-branch-outline', text: 'Runs separately from your Online Store, with its own menu and orders.' },
    { icon: 'bicycle-outline', text: 'Customers order for delivery by Hamads riders, or pickup from you.' },
    { icon: 'shield-checkmark-outline', text: 'Reviewed by Hamads before customers can see it.' },
];

// API limits: start 06:00-22:00, end 07:00-23:00 (defaults 10:00-20:00).
const hours = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => ({ value: from + i, label: hourLabel(from + i) }));
const START_HOURS = hours(6, 22);
const END_HOURS = hours(7, 23);
const hourOf = (v) => (v === undefined || v === null ? null : Number(v));

const fromVendor = (v) => ({
    displayName: v.display_name ?? '',
    description: v.description ?? '',
    pickupAddress: v.pickup_address ?? '',
    lga: v.lga ?? '',
    prepMinutes: String(v.default_prep_minutes ?? 20),
    latitude: v.latitude ?? null,
    longitude: v.longitude ?? null,
});

/** Create the food shop (/setup/food) or edit it (/food/settings). */
export function FoodShopFormScreen() {
    const vendor = useBusinessStore((s) => s.vendor);
    const setVendor = useBusinessStore((s) => s.setVendor);
    const addBusiness = useBusinessStore((s) => s.addBusiness);
    const seller = useAuthStore((s) => s.seller);
    const draft = useRegistrationStore((s) => s.foodDraft);
    const clearDraft = useRegistrationStore((s) => s.setFoodDraft);
    const isEdit = !!vendor;

    const [startValues] = useState(() => (isEdit ? fromVendor(vendor) : {
        ...fromVendor({ default_prep_minutes: 20 }),
        ...(draft ? fromVendor({ ...draft, default_prep_minutes: draft.default_prep_minutes ?? 20 }) : { pickupAddress: seller?.business_address ?? '' }),
    }));
    const initial = useRef(startValues);
    const [values, setValues] = useState(startValues);
    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState(null);
    const [saving, setSaving] = useState(false);
    // Hours planned orders can be delivered in (PUT /food/vendor/schedule-settings).
    const [initialHours] = useState(() => ({ start: hourOf(vendor?.window_start_hour), end: hourOf(vendor?.window_end_hour) }));
    const [startHour, setStartHour] = useState(initialHours.start);
    const [endHour, setEndHour] = useState(initialHours.end);
    const [hoursError, setHoursError] = useState(null);
    // Per-day: closed, or own hours (VendorOut.days / ScheduleSettings.days).
    const [initialDays] = useState(() => daysFromVendor(vendor?.days));
    const [days, setDays] = useState(initialDays);

    const setField = (key) => (value) => {
        setValues((v) => ({ ...v, [key]: key === 'prepMinutes' ? value.replace(/\D/g, '') : value }));
        if (errors[key]) setErrors((e) => ({ ...e, [key]: null }));
    };

    /** From the map: sets the pin and replaces address/LGA with the picked spot's (kept if the lookup found none). */
    const setPin = ({ latitude, longitude, address, lga }) => {
        setValues((v) => ({ ...v, latitude, longitude, pickupAddress: address || v.pickupAddress, lga: lga || v.lga }));
        setErrors((e) => ({ ...e, pin: null, ...(address ? { pickupAddress: null } : {}), ...(lga ? { lga: null } : {}) }));
    };

    const validate = () => {
        const prep = Number(values.prepMinutes);
        const next = {
            displayName: values.displayName.trim().length < 2 ? 'Enter your shop name.' : null,
            pickupAddress: values.pickupAddress.trim().length < 5 ? 'Enter the address riders and customers collect from.' : null,
            lga: values.lga.trim().length < 2 ? 'Enter your LGA.' : null,
            pin: values.latitude == null || values.longitude == null ? 'Pin your shop on the map.' : null,
            prepMinutes: !Number.isInteger(prep) || prep < FOOD_PREP_MIN || prep > FOOD_PREP_MAX ? `Enter ${FOOD_PREP_MIN}–${FOOD_PREP_MAX} minutes.` : null,
        };
        setErrors(next);
        return !Object.values(next).some(Boolean);
    };

    const buildPayload = () => {
        const full = {
            display_name: values.displayName.trim(),
            description: values.description.trim() || null,
            pickup_address: values.pickupAddress.trim(),
            lga: values.lga.trim(),
            default_prep_minutes: Number(values.prepMinutes),
            latitude: values.latitude,
            longitude: values.longitude,
        };
        // Hamads only serves Kano for now.
        if (!isEdit) return { ...full, state: 'Kano' };
        const was = initial.current;
        const p = {};
        if (full.display_name !== was.displayName) p.display_name = full.display_name;
        if ((full.description ?? '') !== was.description) p.description = full.description;
        if (full.pickup_address !== was.pickupAddress) p.pickup_address = full.pickup_address;
        if (full.lga !== was.lga) p.lga = full.lga;
        if (values.prepMinutes !== was.prepMinutes) p.default_prep_minutes = full.default_prep_minutes;
        if (values.latitude !== was.latitude || values.longitude !== was.longitude) {
            p.latitude = full.latitude;
            p.longitude = full.longitude;
        }
        return p;
    };

    const save = async () => {
        if (saving) return;
        setSubmitError(null);
        const hoursSet = startHour !== null || endHour !== null;
        const hoursInvalid = (hoursSet && (startHour === null || endHour === null || endHour <= startHour) ? 'Pick an opening and a closing time, with closing after opening.' : null) ?? daysError(days);
        setHoursError(hoursInvalid);
        if (!validate() || hoursInvalid) return;
        const payload = buildPayload();
        const hoursChanged = startHour !== initialHours.start || endHour !== initialHours.end || JSON.stringify(days) !== JSON.stringify(initialDays);
        if (isEdit && Object.keys(payload).length === 0 && !hoursChanged) {
            router.back();
            return;
        }
        setSaving(true);
        try {
            let saved = vendor;
            if (!isEdit || Object.keys(payload).length) saved = await foodVendorService.saveProfile(payload);
            if (hoursChanged) {
                // The API needs usual hours with the per-day list: default 10:00–20:00 if not picked.
                const start = startHour ?? 10;
                const end = endHour ?? 20;
                const hours = await foodVendorService.saveScheduleSettings({ window_start_hour: start, window_end_hour: end, days: daysPayload(days, start, end) });
                saved = { ...saved, window_start_hour: hours?.window_start_hour ?? start, window_end_hour: hours?.window_end_hour ?? end, days: hours?.days ?? saved?.days };
            }
            setVendor(saved);
            if (!isEdit) await addBusiness('food').catch(() => { });
            clearDraft(null);
            if (isEdit) router.back();
            else router.replace('/food');
        }
        catch (error) {
            setSubmitError(getErrorMessage(error));
        }
        finally {
            setSaving(false);
        }
    };

    return (<SafeScreen edges={['top', 'bottom']}>
      <ScreenHeader title={isEdit ? 'Shop settings' : `Set up your ${BUSINESS.food.name}`}/>
      <View style={styles.flex}>
        <FormScroll bottomOffset={FOOTER_OFFSET} contentContainerStyle={styles.scroll}>
          {!isEdit ? (<Card>
              <View style={styles.introTop}>
                <View style={styles.introIcon}>
                  <Ionicons name={BUSINESS.food.icon} size={24} color={colors.textOnPrimary}/>
                </View>
                <Text style={styles.introText}>{BUSINESS.food.tagline}</Text>
              </View>
              {POINTS.map((p) => (<View key={p.text} style={styles.point}>
                  <Ionicons name={p.icon} size={18} color={colors.primary}/>
                  <Text style={styles.pointText}>{p.text}</Text>
                </View>))}
            </Card>) : null}
          {isEdit && !vendor.is_approved ? (<NoticeBanner title="Under review" message="Your shop becomes visible to customers once Hamads approves it."/>) : null}

          <Card>
            <Text style={styles.cardTitle}>Shop</Text>
            <TextField label="Shop name" placeholder="e.g. Mama Amina's Kitchen" autoCapitalize="words" maxLength={150} value={values.displayName} onChangeText={setField('displayName')} error={errors.displayName} editable={!saving}/>
            <TextField label="Description (optional)" placeholder="What you sell, specialities, opening hours…" autoCapitalize="sentences" multiline maxLength={500} value={values.description} onChangeText={setField('description')} editable={!saving}/>
            <TextField label="Usual prep time (minutes)" placeholder="20" keyboardType="number-pad" maxLength={3} value={values.prepMinutes} onChangeText={setField('prepMinutes')} error={errors.prepMinutes} hint="Used when an item has no prep time of its own." editable={!saving}/>
          </Card>

          <Card>
            <Text style={styles.cardTitle}>Opening hours</Text>
            <Text style={styles.hint}>Your usual hours, then turn off days you’re closed or give a day its own hours. Customers planning an order pick a one-hour slot inside these hours. The Open/Closed switch on your dashboard pauses orders right now.</Text>
            <View style={styles.row}>
              <View style={styles.rowItem}>
                <SelectField label="Opens" placeholder="Not set" options={START_HOURS} value={startHour} onChange={(v) => {
            setStartHour(v);
            setHoursError(null);
        }} disabled={saving}/>
              </View>
              <View style={styles.rowItem}>
                <SelectField label="Closes" placeholder="Not set" options={END_HOURS} value={endHour} onChange={(v) => {
            setEndHour(v);
            setHoursError(null);
        }} disabled={saving}/>
              </View>
            </View>
            <Text style={styles.label}>EACH DAY</Text>
            <DayHoursEditor days={days} onChange={(d) => {
            setDays(d);
            setHoursError(null);
        }} usualStart={startHour} usualEnd={endHour} disabled={saving}/>
            {hoursError ? <Text style={styles.error}>{hoursError}</Text> : null}
          </Card>

          <Card>
            <Text style={styles.cardTitle}>Pickup location</Text>
            <ShopLocationField value={{ latitude: values.latitude, longitude: values.longitude }} onChange={setPin} error={errors.pin} disabled={saving}/>
            <TextField label="Pickup address" placeholder="Shop 4, Zoo Road, Kano" autoCapitalize="sentences" maxLength={500} value={values.pickupAddress} onChangeText={setField('pickupAddress')} error={errors.pickupAddress} editable={!saving}/>
            <View style={styles.row}>
              <View style={styles.rowItem}>
                <TextField label="LGA" placeholder="e.g. Nassarawa" autoCapitalize="words" maxLength={100} value={values.lga} onChangeText={setField('lga')} error={errors.lga} editable={!saving}/>
              </View>
              <View style={styles.rowItem}>
                {/* Hamads only serves Kano for now. */}
                <TextField label="State" value={vendor?.state ?? 'Kano'} editable={false}/>
              </View>
            </View>
          </Card>

          <ErrorMessage message={submitError}/>
        </FormScroll>
        <FormFooter style={styles.footer}>
          <Button title={isEdit ? 'Save changes' : `Create ${BUSINESS.food.name}`} onPress={save} loading={saving}/>
        </FormFooter>
      </View>
    </SafeScreen>);
}
