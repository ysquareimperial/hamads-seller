import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { FormScroll } from '@/components/ui/FormScroll';
import { SafeScreen } from '@/components/ui/SafeScreen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { authService } from '@/features/auth/services/authService';
import { tokenStorage } from '@/features/auth/services/tokenStorage';
import { getErrorMessage } from '@/utils/getErrorMessage';

import { styles } from './ChangePasswordScreen.styles';

/** POST /auth/seller/change-password. The server returns new tokens, which replace the old ones. */
export function ChangePasswordScreen() {
    const [current, setCurrent] = useState('');
    const [next, setNext] = useState('');
    const [confirm, setConfirm] = useState('');
    const [errors, setErrors] = useState({});
    const [error, setError] = useState(null);
    const [saving, setSaving] = useState(false);

    const save = async () => {
        const e = {};
        if (!current) e.current = 'Enter your current password.';
        if (next.length < 8) e.next = 'Use at least 8 characters.';
        else if (next === current) e.next = 'Choose a different password.';
        if (confirm !== next) e.confirm = 'Passwords do not match.';
        setErrors(e);
        if (Object.keys(e).length) return;
        setSaving(true);
        setError(null);
        try {
            const tokens = await authService.changePassword(current, next);
            if (tokens?.access_token && tokens?.refresh_token) await tokenStorage.save(tokens);
            Alert.alert('Password changed', 'Use your new password next time you log in.');
            router.back();
        }
        catch (err) {
            setError(getErrorMessage(err));
        }
        finally {
            setSaving(false);
        }
    };

    return (<SafeScreen edges={['top', 'bottom']}>
      <ScreenHeader title="Change password"/>
      <FormScroll contentContainerStyle={styles.scroll}>
        <Card>
          <TextField label="Current password" isPassword value={current} onChangeText={setCurrent} error={errors.current} autoComplete="current-password" textContentType="password" editable={!saving}/>
          <TextField label="New password" isPassword value={next} onChangeText={setNext} error={errors.next} hint="At least 8 characters." autoComplete="new-password" textContentType="newPassword" editable={!saving}/>
          <TextField label="Confirm new password" isPassword value={confirm} onChangeText={setConfirm} error={errors.confirm} autoComplete="new-password" textContentType="newPassword" editable={!saving} onSubmitEditing={save} returnKeyType="done"/>
        </Card>
        <ErrorMessage message={error}/>
        <Button title="Change password" onPress={save} loading={saving}/>
      </FormScroll>
    </SafeScreen>);
}
