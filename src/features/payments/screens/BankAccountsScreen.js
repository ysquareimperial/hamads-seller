import { useEffect, useState } from 'react';
import { Alert, RefreshControl, Switch, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormScroll } from '@/components/ui/FormScroll';
import { LoadingView } from '@/components/ui/LoadingView';
import { NoticeBanner } from '@/components/ui/NoticeBanner';
import { SafeScreen } from '@/components/ui/SafeScreen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { useAsyncData } from '@/hooks/useAsyncData';
import { colors } from '@/theme';
import { getErrorMessage } from '@/utils/getErrorMessage';

import { BankAccountCard } from '../components/BankAccountCard';
import { paymentsService } from '../services/paymentsService';
import { styles } from './BankAccountsScreen.styles';

const friendly = getErrorMessage;

/**
 * Payout accounts: add, edit (PATCH: re-enter the number; checked with the bank again),
 * delete, and a Default switch on each card when there is more than one.
 */
export function BankAccountsScreen() {
    const { data: accounts, loading, error, reload, setData } = useAsyncData(() => paymentsService.bankAccounts(), []);
    const [banks, setBanks] = useState([]);
    const [refreshing, setRefreshing] = useState(false);
    const [adding, setAdding] = useState(false);
    const [editing, setEditing] = useState(null);
    const [busyId, setBusyId] = useState(null);

    useEffect(() => {
        paymentsService.banks().then(setBanks).catch(() => { });
    }, []);

    const refresh = async () => {
        setRefreshing(true);
        await reload({ silent: true });
        setRefreshing(false);
    };

    const makeDefault = async (account) => {
        setBusyId(account.id);
        try {
            await paymentsService.setDefaultBankAccount(account.id);
            setData((list) => list.map((a) => ({ ...a, is_default: a.id === account.id })));
        }
        catch (e) {
            Alert.alert('Couldn’t change default', friendly(e));
        }
        finally {
            setBusyId(null);
        }
    };

    const remove = (account) => {
        if (account.is_default && accounts.length > 1) {
            Alert.alert('This is your default account', 'Make another account the default first, then delete this one.');
            return;
        }
        Alert.alert('Delete account?', `${account.bank_name ?? 'Bank account'} ••••${account.account_number_last4} will no longer receive payouts.`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    setBusyId(account.id);
                    try {
                        await paymentsService.deleteBankAccount(account.id);
                        setData((list) => list.filter((a) => a.id !== account.id));
                    }
                    catch (e) {
                        Alert.alert('Couldn’t delete', friendly(e));
                    }
                    finally {
                        setBusyId(null);
                    }
                },
            },
        ]);
    };

    const onSaved = (saved, replacedId) => {
        setData((list) => {
            const rest = list.filter((a) => a.id !== replacedId && a.id !== saved.id).map((a) => (saved.is_default ? { ...a, is_default: false } : a));
            const at = list.findIndex((a) => a.id === (replacedId ?? saved.id));
            if (at < 0) return [...rest, saved];
            const next = [...rest];
            next.splice(Math.min(at, next.length), 0, saved);
            return next;
        });
        setAdding(false);
        setEditing(null);
    };

    const many = (accounts?.length ?? 0) > 1;
    const formOpen = adding || editing || (accounts && accounts.length === 0);

    return (<SafeScreen edges={['top', 'bottom']}>
      <ScreenHeader title="Bank accounts"/>
      {loading && !accounts ? (<LoadingView />) : error && !accounts ? (<ErrorState message={error} onRetry={() => reload()}/>) : (<FormScroll contentContainerStyle={styles.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]}/>}>
            <NoticeBanner tone="info" message="Earnings from your Online Store and Food Shop are paid into your default account."/>
            {accounts.map((a) => (<BankAccountCard key={a.id} account={a} showDefaultSwitch={many} onMakeDefault={() => makeDefault(a)} onEdit={() => {
                    setAdding(false);
                    setEditing(a);
                }} onDelete={() => remove(a)} busy={busyId === a.id}/>))}
            {formOpen ? (<BankForm key={editing?.id ?? 'new'} banks={banks} editing={editing} isFirst={accounts.length === 0} onCancel={accounts.length ? () => {
                    setAdding(false);
                    setEditing(null);
                } : null} onSaved={onSaved}/>) : (<Button title="Add another account" variant="secondary" icon="add" onPress={() => setAdding(true)}/>)}
          </FormScroll>)}
    </SafeScreen>);
}

function BankForm({ banks, editing, isFirst, onCancel, onSaved }) {
    const [bankCode, setBankCode] = useState(editing?.bank_code ?? null);
    const [number, setNumber] = useState('');
    const [isDefault, setIsDefault] = useState(editing ? !!editing.is_default : true);
    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState(null);
    const [saving, setSaving] = useState(false);

    const save = async () => {
        const next = {
            bank: !bankCode ? 'Choose your bank.' : null,
            number: number.length !== 10 ? 'Enter your 10-digit account number (NUBAN).' : null,
        };
        setErrors(next);
        setSubmitError(null);
        if (next.bank || next.number) return;
        setSaving(true);
        try {
            const bank = banks.find((b) => b.code === bankCode);
            const fields = { bank_code: bankCode, bank_name: bank?.name ?? editing?.bank_name ?? null, account_number: number };
            const saved = editing
                ? await paymentsService.updateBankAccount(editing.id, { ...fields, ...(isDefault !== !!editing.is_default ? { is_default: isDefault } : {}) })
                : await paymentsService.addBankAccount({ ...fields, is_default: isFirst || isDefault });
            onSaved(saved, editing?.id);
        }
        catch (e) {
            setSubmitError(getErrorMessage(e));
        }
        finally {
            setSaving(false);
        }
    };

    return (<Card>
      <Text style={styles.cardTitle}>{editing ? 'Edit bank account' : 'Add bank account'}</Text>
      <SelectField label="Bank" placeholder={banks.length ? 'Choose your bank' : 'Loading banks…'} options={banks.map((b) => ({ value: b.code, label: b.name }))} value={bankCode} onChange={(v) => {
            setBankCode(v);
            setErrors((e) => ({ ...e, bank: null }));
        }} error={errors.bank} searchable disabled={saving || !banks.length}/>
      <TextField label="Account number" placeholder={editing ? `Re-enter (ends ${editing.account_number_last4})` : '0123456789'} keyboardType="number-pad" maxLength={10} value={number} onChangeText={(t) => {
            setNumber(t.replace(/\D/g, ''));
            setErrors((e) => ({ ...e, number: null }));
        }} error={errors.number} hint="We confirm the account name with your bank." editable={!saving}/>
      {!isFirst ? (<View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Default for payouts</Text>
          <Switch value={isDefault} onValueChange={setIsDefault} disabled={saving} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.surface}/>
        </View>) : null}
      <ErrorMessage message={submitError}/>
      <Button title={editing ? 'Save changes' : 'Save account'} onPress={save} loading={saving}/>
      {onCancel ? <Button title="Cancel" variant="secondary" compact onPress={onCancel} disabled={saving}/> : null}
    </Card>);
}
