import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Linking, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingView } from '@/components/ui/LoadingView';
import { useSupportStore } from '@/store/supportStore';
import { colors } from '@/theme';

import { styles } from './SupportScreen.styles';
import { tawkHtml } from './tawkHtml';

const LOAD_TIMEOUT_MS = 20_000;

// Links the agent sends (target=_blank) open in the phone's browser. No onShouldStartLoadWithRequest on purpose:
// on iOS it makes WebKit wait on the JS thread for every frame Tawk creates, and when JS is busy (polling)
// react-native-webview can answer twice, which crashes the app.
const openExternal = (url) => {
    if (url)
        void Linking.openURL(url).catch(() => { });
};

const STATUS = {
    online: null,
    away: 'Support is away right now. Leave a message and we’ll reply soon.',
    offline: 'We’re offline. Leave a message and we’ll get back to you.',
};

/**
 * Help & support chat, mounted once in the signed-in shell and kept alive while hidden
 * (display: none), so reopening is instant and the session survives leaving the screen.
 */
export function SupportChatHost() {
    const { mounted, visible, login, loading, error, status, hide, fetchLogin, relogin, onAgentMessage, setStatus, setInjector } = useSupportStore();
    const ref = useRef(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        setInjector((js) => ref.current?.injectJavaScript(js));
        return () => setInjector(null);
    }, [setInjector]);

    // Android back button closes the chat instead of leaving the screen underneath.
    useEffect(() => {
        if (!visible)
            return undefined;
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            hide();
            return true;
        });
        return () => sub.remove();
    }, [visible, hide]);

    if (!mounted)
        return null;

    let body;
    if (loading && !login)
        body = <LoadingView />;
    else if (error && !login)
        body = <ErrorState title="Chat unavailable" message={error} onRetry={fetchLogin}/>;
    else if (login) {
        // A new login or a retry remounts the page with fresh state.
        body = (<ChatPage key={`${login.userId}:${attempt}`} webRef={ref} login={login} visible={visible} onStatus={setStatus} onAgentMessage={onAgentMessage} onMinimize={hide} onRetry={(kind) => (kind === 'login' ? relogin() : setAttempt((n) => n + 1))}/>);
    }

    const notice = status ? STATUS[status] : null;

    return (<View style={[styles.host, !visible && styles.hidden]} pointerEvents={visible ? 'auto' : 'none'}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title} accessibilityRole="header">Help & support</Text>
            <View style={styles.statusRow}>
              <View style={[styles.dot, status === 'online' ? styles.dotOn : styles.dotOff]}/>
              <Text style={styles.statusText}>{status === 'online' ? 'Online' : status === 'away' ? 'Away' : status === 'offline' ? 'Offline' : 'Connecting…'}</Text>
            </View>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close chat" onPress={hide} hitSlop={10} style={styles.close}>
            <Ionicons name="chevron-down" size={22} color={colors.text}/>
          </Pressable>
        </View>
        {notice ? (<View style={styles.notice}>
            <Ionicons name="moon-outline" size={16} color={colors.warning}/>
            <Text style={styles.noticeText}>{notice}</Text>
          </View>) : null}
        {body}
      </SafeAreaView>
    </View>);
}

function ChatPage({ webRef, login, visible, onStatus, onAgentMessage, onMinimize, onRetry }) {
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(null); // null | 'load' | 'login'
    const [reason, setReason] = useState(null); // tawk.to's own error text, shown in dev builds
    // Built once for this login so a re-render never hands the WebView a "new" page and reloads the chat.
    const source = useMemo(() => ({ html: tawkHtml({ login, background: colors.background }), baseUrl: 'https://hamads.shop' }), [login]);

    // Widget didn't load in time (blocked network, Tawk down): offer a retry instead of a blank page.
    useEffect(() => {
        if (!visible || ready || failed)
            return undefined;
        const t = setTimeout(() => setFailed('load'), LOAD_TIMEOUT_MS);
        return () => clearTimeout(t);
    }, [visible, ready, failed]);

    const onMessage = (event) => {
        let msg;
        try {
            msg = JSON.parse(event.nativeEvent.data);
        }
        catch {
            return;
        }
        if (msg.type === 'loaded')
            setReady(true);
        else if (msg.type === 'status')
            onStatus(msg.status);
        else if (msg.type === 'agent_message')
            onAgentMessage();
        else if (msg.type === 'login_error') {
            if (__DEV__)
                console.warn('[tawk] login rejected:', msg.error, '| userId:', login.userId, '| hash length:', login.hash?.length ?? 0);
            setReason(msg.error ?? null);
            setFailed('login');
        }
        else if (msg.type === 'minimized')
            onMinimize();
    };

    if (failed) {
        return (<ErrorState title={failed === 'login' ? 'Couldn’t sign you in to chat' : 'Chat didn’t load'} message={__DEV__ && reason ? `tawk.to said: ${reason}` : 'Check your connection and try again.'} onRetry={() => onRetry(failed)}/>);
    }

    return (<View style={styles.flex}>
      <WebView ref={webRef} style={styles.web} source={source} originWhitelist={['*']} javaScriptEnabled domStorageEnabled thirdPartyCookiesEnabled onMessage={onMessage} onError={() => setFailed('load')} onOpenWindow={(e) => openExternal(e.nativeEvent.targetUrl)}/>
      {!ready ? (<View style={styles.overlay}>
          <LoadingView />
        </View>) : null}
    </View>);
}
