import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';

import { FOOTER_OFFSET, FormFooter } from '@/components/ui/FormFooter';
import { FormScroll } from '@/components/ui/FormScroll';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconButton } from '@/components/ui/IconButton';
import { LoadingView } from '@/components/ui/LoadingView';
import { SafeScreen } from '@/components/ui/SafeScreen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { FOOD_PREP_MAX, FOOD_PREP_MIN } from '@/config';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useBusinessStore } from '@/store/businessStore';
import { useRefreshStore } from '@/store/refreshStore';
import { colors } from '@/theme';
import { ImagePickerGrid } from '@/features/products/components/ImagePickerGrid';
import { keyFromImageUrl } from '@/features/products/services/imageUpload';
import { getErrorMessage } from '@/utils/getErrorMessage';
import { VideoPicker } from '@/features/media/VideoPicker';
import { share, sharePayload } from '@/features/share/shareService';

import { OptionGroupsEditor } from '../components/OptionGroupsEditor';
import { ScheduleFields } from '../components/ScheduleFields';
import { foodItemCache } from '../foodCache';
import { useFoodCategories } from '../hooks/useFoodCategories';
import { foodVendorService } from '../services/foodVendorService';
import { toForm, toPayload } from '../utils/dishOptions';
import { isDefaultSchedule, schedulePayload, scheduleForm, validateScheduleForm } from '../utils/schedule';
import { styles } from './MenuItemFormScreen.styles';

const EMPTY = { name: '', description: '', category: null, price: '', prepMinutes: '', isAvailable: true, photos: [], video: null };
const samePhotos = (a, b) => a.length === b.length && a.every((img, i) => img.uri === b[i].uri);

const fromItem = (item) => ({
    name: item.name,
    description: item.description ?? '',
    category: item.category,
    price: String(Number(item.price)),
    prepMinutes: item.prep_minutes ? String(item.prep_minutes) : '',
    isAvailable: item.is_available,
    photos: (item.image_urls?.length ? item.image_urls : item.image_url ? [item.image_url] : []).map((uri, i) => ({ id: `existing-${i}`, uri, kind: 'existing' })),
    video: item.video_url ? { uri: item.video_url, kind: 'existing' } : null,
});

const cleanMoney = (text) => {
    const stripped = text.replace(/[^\d.]/g, '');
    const [whole, ...rest] = stripped.split('.');
    return rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole;
};

/**
 * Add / edit a dish with everything on one screen: up to 10 photos, details, price, availability,
 * options (protein, drink, extras) and when it's sold + daily limits.
 * Create: POST item, then PUT options and schedule. If one of those fails the item is
 * kept and the next tap retries only what's left. Edit: sends only what changed.
 */
export function MenuItemFormScreen() {
    const { id } = useLocalSearchParams();
    const isEdit = !!id;
    const vendor = useBusinessStore((s) => s.vendor);
    const bumpFoodItems = useRefreshStore((s) => s.bumpFoodItems);
    const { categories } = useFoodCategories();
    const cached = isEdit ? foodItemCache.get(id) : null;

    const [startValues] = useState(() => (cached ? fromItem(cached) : EMPTY));
    const initial = useRef(startValues);
    const [values, setValues] = useState(startValues);
    const [loading, setLoading] = useState(isEdit && !cached);
    const [loadError, setLoadError] = useState(null);
    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState(null);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    // Options and schedule start from the server; null = untouched (not re-sent).
    const [optionsForm, setOptionsForm] = useState(null);
    const [optionErrors, setOptionErrors] = useState({});
    const [schedule, setSchedule] = useState(null);
    const [scheduleError, setScheduleError] = useState(null);
    const [switchingId, setSwitchingId] = useState(null);
    // Set once a new dish is created, so a retry doesn't create it twice.
    const [createdItem, setCreatedItem] = useState(null);
    // Per-date limits only come from the schedule endpoint; the item row has the rest.
    const { data: scheduleData } = useAsyncData(() => (isEdit ? foodVendorService.itemSchedule(id) : Promise.resolve(null)), [id]);

    // No single-item endpoint: fall back to the list when opened without a cached row.
    useEffect(() => {
        if (!isEdit || cached) return undefined;
        let active = true;
        foodVendorService.listItems().then((list) => {
            if (!active) return;
            foodItemCache.put(list);
            const item = list.find((i) => i.id === id);
            if (item) {
                initial.current = fromItem(item);
                setValues(initial.current);
            }
            else setLoadError('This item no longer exists.');
        }).catch((e) => active && setLoadError(getErrorMessage(e))).finally(() => active && setLoading(false));
        return () => {
            active = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const setField = (key) => (value) => {
        const next = key === 'price' ? cleanMoney(value) : key === 'prepMinutes' ? value.replace(/\D/g, '') : value;
        setValues((v) => ({ ...v, [key]: next }));
        if (errors[key]) setErrors((e) => ({ ...e, [key]: null }));
    };

    const validate = () => {
        const prep = values.prepMinutes === '' ? null : Number(values.prepMinutes);
        const next = {
            name: values.name.trim().length < 2 ? 'Enter the item name.' : null,
            category: !values.category ? 'Choose a category.' : null,
            price: !(Number(values.price) > 0) ? 'Enter a price greater than 0.' : null,
            prepMinutes: prep !== null && (prep < FOOD_PREP_MIN || prep > FOOD_PREP_MAX) ? `Enter ${FOOD_PREP_MIN}–${FOOD_PREP_MAX} minutes, or leave blank.` : null,
        };
        setErrors(next);
        return !Object.values(next).some(Boolean);
    };

    /** Uploads new photos (compressed) one by one; existing ones keep their key. Order = gallery order. */
    const imageKeys = async () => {
        const keys = [];
        for (const img of values.photos) keys.push(img.kind === 'new' ? await foodVendorService.uploadItemImage(img) : keyFromImageUrl(img.uri));
        return keys;
    };

    /** The new video's key, uploaded once (a retry reuses it). */
    const videoKey = useRef({ uri: null, key: null });
    // { sent, total, rate, eta } while the video uploads, for the progress bar.
    const [videoUpload, setVideoUpload] = useState(null);
    const cancelVideo = useRef(null);
    const uploadNewVideo = async () => {
        if (videoKey.current.uri === values.video.uri) return videoKey.current.key;
        setVideoUpload({ sent: 0, total: values.video.bytes ?? 0, rate: 0, eta: null });
        try {
            const key = await foodVendorService.uploadItemVideo(values.video, setVideoUpload, (cancel) => {
                cancelVideo.current = cancel;
            });
            videoKey.current = { uri: values.video.uri, key };
            return key;
        }
        finally {
            cancelVideo.current = null;
            setVideoUpload(null);
        }
    };

    const finish = (message) => {
        bumpFoodItems();
        router.back();
        Alert.alert(message);
    };

    const save = async () => {
        if (saving) return;
        setSubmitError(null);
        const okCore = validate();
        const { errors: optErrs, payload: optionsPayload } = toPayload(groups);
        setOptionErrors(optErrs);
        const schedInvalid = validateScheduleForm(scheduleValues);
        setScheduleError(schedInvalid);
        if (!okCore || !optionsPayload || schedInvalid) {
            setSubmitError(!okCore ? 'Check the highlighted fields.' : !optionsPayload ? 'Fix the highlighted options.' : schedInvalid);
            return;
        }
        setSaving(true);
        let step = 'item';
        try {
            const prep = values.prepMinutes === '' ? null : Number(values.prepMinutes);
            let itemId = id;
            let saved = null;
            if (!isEdit) {
                let made = createdItem;
                if (!made) {
                    const keys = await imageKeys();
                    const video = values.video?.kind === 'new' ? await uploadNewVideo() : null;
                    made = await foodVendorService.createItem({
                        name: values.name.trim(),
                        description: values.description.trim() || null,
                        category: values.category,
                        price: values.price,
                        prep_minutes: prep,
                        is_available: values.isAvailable,
                        ...(keys.length ? { image_keys: keys } : {}),
                        ...(video ? { video_key: video } : {}),
                    });
                    setCreatedItem(made);
                    foodItemCache.put([made]);
                }
                itemId = made.id;
                saved = made;
                step = 'options';
                if (optionsPayload.length) saved = { ...saved, option_groups: await foodVendorService.saveItemOptions(itemId, optionsPayload) };
                step = 'schedule';
                if (!isDefaultSchedule(scheduleValues)) await foodVendorService.saveItemSchedule(itemId, schedulePayload(scheduleValues));
                foodItemCache.put([saved]);
                finish('Added to your menu');
                return;
            }
            const was = initial.current;
            const p = {};
            if (values.name.trim() !== was.name) p.name = values.name.trim();
            if (values.description.trim() !== was.description) p.description = values.description.trim() || null;
            if (values.category !== was.category) p.category = values.category;
            if (values.price !== was.price) p.price = values.price;
            if (values.prepMinutes !== was.prepMinutes) p.prep_minutes = prep;
            if (values.isAvailable !== was.isAvailable) p.is_available = values.isAvailable;
            if (!samePhotos(values.photos, was.photos)) p.image_keys = await imageKeys();
            // A new key replaces the video, null removes it; leaving it out keeps it.
            if ((values.video?.uri ?? null) !== (was.video?.uri ?? null)) p.video_key = values.video ? await uploadNewVideo() : null;
            if (Object.keys(p).length) saved = await foodVendorService.updateItem(itemId, p);
            step = 'options';
            if (optionsForm) {
                const groupsOut = await foodVendorService.saveItemOptions(itemId, optionsPayload);
                saved = { ...(saved ?? foodItemCache.get(itemId)), option_groups: Array.isArray(groupsOut) ? groupsOut : optionsPayload };
            }
            step = 'schedule';
            if (schedule) await foodVendorService.saveItemSchedule(itemId, schedulePayload(scheduleValues));
            if (saved) foodItemCache.put([saved]);
            finish('Saved');
        }
        catch (error) {
            const msg = getErrorMessage(error);
            if (!isEdit && step !== 'item') setSubmitError(`The dish was added, but its ${step} didn’t save: ${msg} Tap “Try again”.`);
            else setSubmitError(step === 'item' ? msg : `Couldn’t save the ${step}: ${msg}`);
        }
        finally {
            setSaving(false);
        }
    };

    /** Saved choices switch instantly ("chicken is finished"); the form follows. */
    const toggleChoice = async (g, c, available) => {
        setSwitchingId(c.id);
        try {
            const result = await foodVendorService.setChoiceAvailability(id, c.id, available);
            const current = foodItemCache.get(id);
            if (current && Array.isArray(result)) foodItemCache.put([{ ...current, option_groups: result }]);
            const flip = (list) => list.map((x) => ({ ...x, choices: x.choices.map((y) => (y.id === c.id ? { ...y, available } : y)) }));
            if (optionsForm) setOptionsForm(flip(optionsForm));
            bumpFoodItems();
        }
        catch (e) {
            setSubmitError(getErrorMessage(e));
        }
        finally {
            setSwitchingId(null);
        }
    };

    const confirmDelete = () => {
        Alert.alert('Delete item?', 'It will be removed from your menu.', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    setDeleting(true);
                    try {
                        await foodVendorService.deleteItem(id);
                        foodItemCache.remove(id);
                        bumpFoodItems();
                        router.back();
                    }
                    catch (e) {
                        setSubmitError(getErrorMessage(e));
                    }
                    finally {
                        setDeleting(false);
                    }
                },
            },
        ]);
    };

    const busy = saving || deleting;
    // Re-read when the cache changes (instant choice switches, other screens).
    useRefreshStore((s) => s.foodItems);
    const item = isEdit ? foodItemCache.get(id) : null;
    const groups = optionsForm ?? toForm(item?.option_groups ?? []);
    const scheduleValues = schedule ?? scheduleForm(scheduleData ?? item);
    const header = (<ScreenHeader title={isEdit ? 'Edit item' : 'New menu item'} right={isEdit ? (<>
          {item ? <IconButton icon="share-social-outline" accessibilityLabel="Share dish" onPress={() => share(sharePayload.dish(item, vendor?.display_name))}/> : null}
          <IconButton icon="trash-outline" accessibilityLabel="Delete item" onPress={confirmDelete}/>
        </>) : null}/>);

    if (loading || loadError) {
        return (<SafeScreen edges={['top', 'bottom']}>
        {header}
        {loading ? <LoadingView /> : <ErrorState message={loadError}/>}
      </SafeScreen>);
    }

    return (<SafeScreen edges={['top', 'bottom']}>
      {header}
      <View style={styles.flex}>
        <FormScroll bottomOffset={FOOTER_OFFSET} contentContainerStyle={styles.scroll}>
          <Card>
            <ImagePickerGrid images={values.photos} onChange={setField('photos')} disabled={busy}/>
            <Text style={styles.hint}>Up to 10 photos. The first is the cover. Clear, bright photos sell food best.</Text>
          </Card>

          <Card>
            <VideoPicker value={values.video} onChange={setField('video')} upload={videoUpload} onCancelUpload={() => cancelVideo.current?.()} hint="Goes live straight away. A short clip of the dish being served works best." disabled={busy}/>
          </Card>

          <Card>
            <TextField label="Item name" placeholder="e.g. Jollof rice with chicken" autoCapitalize="sentences" maxLength={150} value={values.name} onChangeText={setField('name')} error={errors.name} editable={!busy}/>
            <TextField label="Description (optional)" placeholder="Portion size, sides, spice level…" autoCapitalize="sentences" multiline maxLength={1000} value={values.description} onChangeText={setField('description')} editable={!busy}/>
            <SelectField label="Category" placeholder="Choose a category" options={categories.map((c) => ({ value: c.key, label: c.label }))} value={values.category} onChange={setField('category')} error={errors.category} disabled={busy}/>
          </Card>

          <Card>
            <View style={styles.row}>
              <View style={styles.rowItem}>
                <TextField label="Price" prefix="₦" placeholder="0" keyboardType="decimal-pad" value={values.price} onChangeText={setField('price')} error={errors.price} editable={!busy}/>
              </View>
              <View style={styles.rowItem}>
                <TextField label="Prep time (min)" placeholder={String(vendor?.default_prep_minutes ?? 20)} keyboardType="number-pad" maxLength={3} value={values.prepMinutes} onChangeText={setField('prepMinutes')} error={errors.prepMinutes} editable={!busy}/>
              </View>
            </View>
            <Text style={styles.hint}>{`Leave prep time blank to use your shop default (${vendor?.default_prep_minutes ?? 20} min).`}</Text>
          </Card>

          <Card>
            <View style={styles.switchRow}>
              <View style={styles.switchText}>
                <Text style={styles.cardTitle}>Available now</Text>
                <Text style={styles.hint}>Turn off when it sells out. You can switch it from the menu too.</Text>
              </View>
              <Switch value={values.isAvailable} onValueChange={setField('isAvailable')} disabled={busy} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.surface}/>
            </View>
          </Card>

          <Text style={styles.section}>OPTIONS</Text>
          <OptionGroupsEditor groups={groups} onChange={setOptionsForm} errors={optionErrors} basePrice={values.price} onToggleChoice={isEdit ? toggleChoice : undefined} switchingId={switchingId} disabled={busy}/>

          <Text style={styles.section}>SCHEDULE</Text>
          <ScheduleFields values={scheduleValues} onChange={(v) => {
            setSchedule(v);
            setScheduleError(null);
        }} disabled={busy}/>
          {scheduleError ? <ErrorMessage message={scheduleError}/> : null}
          {isEdit ? (<Button title="Upcoming days & per-day limits" variant="secondary" icon="calendar-outline" compact onPress={() => router.push(`/food/menu/${id}/schedule`)} disabled={busy}/>) : null}

          <ErrorMessage message={submitError}/>
        </FormScroll>
        <FormFooter style={styles.footer}>
          <Button title={isEdit ? 'Save changes' : createdItem ? 'Try again' : 'Add to menu'} onPress={save} loading={saving} disabled={deleting}/>
        </FormFooter>
      </View>
    </SafeScreen>);
}
