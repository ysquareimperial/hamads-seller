import { Redirect, Stack } from 'expo-router';

import { SupportChatHost } from '@/features/support/SupportChatHost';
import { SupportFab } from '@/features/support/SupportFab';
import { useAuthStore } from '@/store/authStore';
import { colors } from '@/theme';

export default function AppLayout() {
    const status = useAuthStore((s) => s.status);
    if (status !== 'authenticated') return <Redirect href="/login"/>;
    return (<>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}/>
      {/* Help button on every signed-in screen, and the live chat kept alive behind it. */}
      <SupportFab />
      <SupportChatHost />
    </>);
}
