import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { ErrorState } from '@/components/ui/ErrorState';
import { FOOTER_OFFSET, FormFooter } from '@/components/ui/FormFooter';
import { FormScroll } from '@/components/ui/FormScroll';
import { LoadingView } from '@/components/ui/LoadingView';
import { SafeScreen } from '@/components/ui/SafeScreen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useRefreshStore } from '@/store/refreshStore';
import { getErrorMessage } from '@/utils/getErrorMessage';

import { OptionGroupsEditor } from '../components/OptionGroupsEditor';
import { foodItemCache } from '../foodCache';
import { foodVendorService } from '../services/foodVendorService';
import { toForm, toPayload } from '../utils/dishOptions';
import { styles } from './DishOptionsScreen.styles';

/**
 * GET/PUT /food/vendor/items/{id}/options on its own screen (the item form has the same editor).
 * Saved choices switch instantly; Save sends the rest, says so, and goes back.
 */
export function DishOptionsScreen() {
    const { id } = useLocalSearchParams();
    const item = foodItemCache.get(id);
    const bumpFoodItems = useRefreshStore((s) => s.bumpFoodItems);
    const { data, loading, error, reload, setData } = useAsyncData(() => foodVendorService.itemOptions(id), [id]);
    const [form, setForm] = useState(null);
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState(null);
    const [switchingId, setSwitchingId] = useState(null);

    const groups = form ?? toForm(data ?? []);

    const syncCache = (result) => {
        if (item) foodItemCache.put([{ ...item, option_groups: result }]);
        bumpFoodItems();
    };

    const toggleChoice = async (g, c, available) => {
        setSwitchingId(c.id);
        setSaveError(null);
        try {
            const result = await foodVendorService.setChoiceAvailability(id, c.id, available);
            if (Array.isArray(result)) {
                setData(result);
                syncCache(result);
            }
            if (form) setForm(form.map((x) => ({ ...x, choices: x.choices.map((y) => (y.id === c.id ? { ...y, available } : y)) })));
        }
        catch (e) {
            setSaveError(getErrorMessage(e));
        }
        finally {
            setSwitchingId(null);
        }
    };

    const save = async () => {
        const { errors: found, payload } = toPayload(groups);
        setErrors(found);
        setSaveError(payload ? null : 'Fix the highlighted options.');
        if (!payload) return;
        setSaving(true);
        try {
            const result = await foodVendorService.saveItemOptions(id, payload);
            syncCache(Array.isArray(result) ? result : payload);
            router.back();
            Alert.alert('Options saved');
        }
        catch (e) {
            setSaveError(getErrorMessage(e));
            setSaving(false);
        }
    };

    const header = <ScreenHeader title="Dish options" subtitle={item?.name}/>;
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

    return (<SafeScreen edges={['top', 'bottom']}>
      {header}
      <View style={styles.flex}>
        <FormScroll bottomOffset={FOOTER_OFFSET} contentContainerStyle={styles.scroll}>
          <OptionGroupsEditor groups={groups} onChange={setForm} errors={errors} basePrice={item?.price} onToggleChoice={toggleChoice} switchingId={switchingId} disabled={saving}/>
          <ErrorMessage message={saveError}/>
        </FormScroll>
        <FormFooter style={styles.footer}>
          <Button title="Save options" onPress={save} loading={saving} disabled={!form}/>
        </FormFooter>
      </View>
    </SafeScreen>);
}
