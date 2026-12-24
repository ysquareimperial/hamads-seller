import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { usePushNotifications } from '@/features/notifications/usePushNotifications';
import { ShareSheetHost } from '@/features/share/ShareSheetHost';
import { useOrderSocket } from '@/features/orders/useOrderSocket';
import { useAuthStore } from '@/store/authStore';
import { colors } from '@/theme';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
    return (<KeyboardProvider>
      <ThemeProvider>
        <AppShell />
      </ThemeProvider>
    </KeyboardProvider>);
}

function AppShell() {
    const { scheme } = useTheme();
    const status = useAuthStore((s) => s.status);
    const restoreSession = useAuthStore((s) => s.restoreSession);
    usePushNotifications();
    useOrderSocket();

    useEffect(() => {
        void restoreSession();
    }, [restoreSession]);

    useEffect(() => {
        if (status !== 'loading') void SplashScreen.hideAsync();
    }, [status]);

    // The native window behind the app is white by default; match the theme so no white strip shows.
    useEffect(() => {
        void SystemUI.setBackgroundColorAsync(colors.background);
    }, [scheme]);

    if (status === 'loading') return null;

    // key={scheme} remounts the navigator so every screen re-reads the live palette.
    return (<>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'}/>
      <Stack key={scheme} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}/>
      <ShareSheetHost key={`share-${scheme}`}/>
    </>);
}
