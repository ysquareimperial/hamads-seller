import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, Text } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { FormScroll } from '@/components/ui/FormScroll';
import { OtpInput } from '@/components/ui/OtpInput';
import { PhoneField } from '@/components/ui/PhoneField';
import { SafeScreen } from '@/components/ui/SafeScreen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { OTP_FROM_RESPONSE, OTP_LENGTH, OTP_RESEND_SECONDS } from '@/config';
import { authService } from '@/features/auth/services/authService';
import { extractOtp, normalizeEmail, normalizePhone, validateEmail, validateOtp, validatePhone } from '@/features/auth/utils/validation';
import { useAuthStore } from '@/store/authStore';
import { formatPhone } from '@/utils/format';
import { getErrorMessage } from '@/utils/getErrorMessage';

import { styles } from './ChangeContactScreen.styles';

const KINDS = {
    phone: {
        title: 'Change phone number',
        current: (s) => formatPhone(s?.phone_number),
        validate: validatePhone,
        normalize: normalizePhone,
        display: formatPhone,
        same: (s, v) => s?.phone_number === v,
        request: authService.requestPhoneChange,
        verify: authService.verifyPhoneChange,
        done: 'Phone number changed. Use the new number next time you log in.',
        sentBy: 'SMS',
    },
    email: {
        title: 'Change email',
        current: (s) => s?.email,
        validate: validateEmail,
        normalize: normalizeEmail,
        display: (v) => v,
        same: (s, v) => s?.email?.toLowerCase() === v,
        request: authService.requestEmailChange,
        verify: authService.verifyEmailChange,
        done: 'Email changed.',
        sentBy: 'email',
    },
};

/**
 * Change phone or email: new value + current password -> code sent to the NEW phone/email
 * -> enter the 6-digit code -> profile updated.
 */
export function ChangeContactScreen({ kind }) {
    const k = KINDS[kind];
    const seller = useAuthStore((s) => s.seller);
    const setSeller = useAuthStore((s) => s.setSeller);
    const [value, setValue] = useState('');
    const [password, setPassword] = useState('');
    const [sentTo, setSentTo] = useState(null);
    const [code, setCode] = useState('');
    const [errors, setErrors] = useState({});
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const [cooldown, setCooldown] = useState(0);

    useEffect(() => {
        if (cooldown <= 0) return undefined;
        const t = setTimeout(() => setCooldown((s) => s - 1), 1000);
        return () => clearTimeout(t);
    }, [cooldown]);

    const send = async () => {
        const e = { value: k.validate(value), password: password ? null : 'Enter your current password.' };
        const normalized = e.value ? null : k.normalize(value);
        if (normalized && k.same(seller, normalized)) e.value = 'That is already your current one.';
        setErrors(e);
        setError(null);
        if (e.value || e.password) return;
        setBusy(true);
        try {
            const res = await k.request(normalized, password);
            setSentTo(normalized);
            setCooldown(OTP_RESEND_SECONDS);
            const dev = OTP_FROM_RESPONSE ? (res?.dev_otp_code ?? res?.dev_email_code ?? extractOtp(res, OTP_LENGTH)) : null;
            setCode(dev ? String(dev) : '');
        }
        catch (err) {
            setError(getErrorMessage(err));
        }
        finally {
            setBusy(false);
        }
    };

    const verify = async () => {
        const invalid = validateOtp(code);
        setError(invalid);
        if (invalid) return;
        setBusy(true);
        try {
            const updated = await k.verify(sentTo, code);
            if (updated?.id) setSeller(updated);
            else void useAuthStore.getState().loadSeller();
            router.back();
            Alert.alert('Saved', k.done);
        }
        catch (err) {
            setError(getErrorMessage(err));
            setBusy(false);
        }
    };

    return (<SafeScreen edges={['top', 'bottom']}>
      <ScreenHeader title={k.title}/>
      <FormScroll contentContainerStyle={styles.scroll}>
        {!sentTo ? (<Card>
            <Text style={styles.current}>{`Current: ${k.current(seller) ?? '—'}`}</Text>
            {kind === 'phone' ? (<PhoneField label="New phone number" value={value} onChangeText={(t) => {
                    setValue(t);
                    setErrors((x) => ({ ...x, value: null }));
                }} error={errors.value} editable={!busy}/>) : (<TextField label="New email" placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={value} onChangeText={(t) => {
                    setValue(t);
                    setErrors((x) => ({ ...x, value: null }));
                }} error={errors.value} editable={!busy}/>)}
            <TextField label="Current password" isPassword value={password} onChangeText={(t) => {
                setPassword(t);
                setErrors((x) => ({ ...x, password: null }));
            }} error={errors.password} autoComplete="current-password" textContentType="password" editable={!busy} onSubmitEditing={send} returnKeyType="send"/>
            <Text style={styles.hint}>{`We’ll send a ${OTP_LENGTH}-digit code by ${k.sentBy} to the new ${kind === 'phone' ? 'number' : 'address'}.`}</Text>
          </Card>) : (<Card>
            <Text style={styles.current}>{`Enter the code sent to ${k.display(sentTo)}`}</Text>
            <OtpInput value={code} onChange={setCode} length={OTP_LENGTH} hasError={!!error} editable={!busy} autoFocus/>
            <Pressable accessibilityRole="button" disabled={busy || cooldown > 0} onPress={send}>
              <Text style={[styles.link, cooldown > 0 && styles.linkOff]}>{cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => {
                setSentTo(null);
                setCode('');
                setError(null);
            }}>
              <Text style={styles.link}>{kind === 'phone' ? 'Use a different number' : 'Use a different email'}</Text>
            </Pressable>
          </Card>)}
        <ErrorMessage message={error}/>
        <Button title={sentTo ? 'Verify and save' : 'Send code'} onPress={sentTo ? verify : send} loading={busy}/>
      </FormScroll>
    </SafeScreen>);
}
