import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';

import { apiClient } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { colors } from '@/theme';

const TOKEN_KEY = 'push.expo_token';
export const ANDROID_CHANNEL = 'orders';

// Show pushes as banners even while the app is open.
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
    }),
});

/**
 * What happened the last time this phone tried to sign up for pushes, so the Account
 * screen can show it: idle | working | registered | denied | unsupported | error.
 */
export const usePushStatus = create(() => ({ state: 'idle', token: null, error: null }));
const setStatus = (state, extra = {}) => usePushStatus.setState({ state, error: null, ...extra });

const projectId = () => Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? null;

/** Expo Go on Android can't receive remote pushes (needs a development or store build). */
const pushUnsupported = () => Platform.OS === 'web'
    || !Device.isDevice
    || (Platform.OS === 'android' && Constants.executionEnvironment === ExecutionEnvironment.StoreClient);

// One registration at a time, and the server is told about a token once per app run.
// (Getting a token fires Expo's push-token event, which used to call this again in a loop.)
let inflight = null;
let savedThisRun = null;

/**
 * Asks permission, gets this phone's Expo push token and saves it on the server
 * (POST /notifications/devices). Safe to call often: concurrent calls share one run,
 * and an unchanged token isn't re-sent. `force` re-sends (the Try again button). Never throws.
 */
export function registerForPush({ force = false } = {}) {
    inflight ??= doRegister(force).finally(() => {
        inflight = null;
    });
    return inflight;
}

async function doRegister(force) {
    if (pushUnsupported()) {
        setStatus('unsupported', { error: Device.isDevice ? 'Pushes need a development or store build (not Expo Go).' : 'Pushes only work on a real phone.' });
        return null;
    }
    setStatus('working', { token: usePushStatus.getState().token });
    let step = 'permission';
    try {
        if (Platform.OS === 'android') {
            await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL, {
                name: 'Orders and updates',
                // eslint-disable-next-line import/namespace -- re-exported enum the linter can't see
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: colors.primary,
                sound: 'default',
            });
        }
        let { status } = await Notifications.getPermissionsAsync();
        if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
        if (status !== 'granted') {
            setStatus('denied', { error: 'Notifications are turned off for Hamads Seller in your phone settings.' });
            return null;
        }
        const id = projectId();
        if (!id) {
            setStatus('error', { error: 'The app has no EAS project id (extra.eas.projectId in app.json).' });
            return null;
        }
        step = 'token';
        const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id });
        if (!force && token === savedThisRun) {
            setStatus('registered', { token });
            return token;
        }
        step = 'server';
        await apiClient.post(endpoints.notifications.devices, { token, platform: Platform.OS === 'ios' ? 'ios' : 'android' });
        savedThisRun = token;
        await SecureStore.setItemAsync(TOKEN_KEY, token).catch(() => { });
        setStatus('registered', { token });
        return token;
    }
    catch (e) {
        const message = e?.response?.data?.detail ?? e?.message ?? String(e);
        const where = { permission: 'Asking permission failed', token: 'Could not get a push token from Expo/Firebase', server: 'Could not save the token on the Hamads server' }[step];
        setStatus('error', { error: `${where}: ${typeof message === 'string' ? message : JSON.stringify(message)}` });
        console.warn('[push] registration failed:', step, message);
        return null;
    }
}

/** Stops pushes to this phone (POST /notifications/devices/remove). Call before logging out. Never throws. */
export async function unregisterPush() {
    try {
        const token = await SecureStore.getItemAsync(TOKEN_KEY);
        if (!token) return;
        await apiClient.post(endpoints.notifications.removeDevice, { token });
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        savedThisRun = null;
        setStatus('idle', { token: null });
    }
    catch {
        // best-effort
    }
}
