import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconButton } from '@/components/ui/IconButton';
import { LoadingView } from '@/components/ui/LoadingView';
import { SafeScreen } from '@/components/ui/SafeScreen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { usePagedList } from '@/hooks/usePagedList';
import { useNotificationStore } from '@/store/notificationStore';
import { colors } from '@/theme';
import { formatDateTime } from '@/utils/format';

import { notificationIcon, notificationRoute } from './notificationRoute';
import { notificationsService } from './notificationsService';
import { styles } from './NotificationsScreen.styles';

/**
 * GET /notifications: the bell list, newest first. Tapping marks read and opens the related screen;
 * long-press deletes one; the menu marks all read or clears the list.
 */
export function NotificationsScreen() {
    const setUnread = useNotificationStore((s) => s.setUnread);
    const refreshUnread = useNotificationStore((s) => s.refresh);
    const [busy, setBusy] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const list = usePagedList(async (page) => {
        const res = await notificationsService.list(page);
        setUnread(res.unread_count ?? 0);
        return res;
    }, []);

    const open = async (n) => {
        if (!n.read_at) {
            list.setItems((items) => items.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)));
            notificationsService.markRead(n.id).then(setUnread).catch(() => { });
        }
        const route = notificationRoute(n);
        if (route) router.push(route);
    };

    const run = async (task) => {
        setBusy(true);
        try {
            await task();
        }
        catch {
            Alert.alert('Something went wrong', 'Please try again.');
        }
        finally {
            setBusy(false);
        }
    };

    const readAll = () => run(async () => {
        setUnread(await notificationsService.markAllRead());
        const now = new Date().toISOString();
        list.setItems((items) => items.map((x) => ({ ...x, read_at: x.read_at ?? now })));
    });

    const clear = (readOnly) => run(async () => {
        await notificationsService.clear({ readOnly });
        list.setItems((items) => (readOnly ? items.filter((x) => !x.read_at) : []));
        void refreshUnread();
    });

    const remove = (n) => {
        Alert.alert('Delete notification?', n.title, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: () => run(async () => {
                    await notificationsService.remove(n.id);
                    list.setItems((items) => items.filter((x) => x.id !== n.id));
                    if (!n.read_at) void refreshUnread();
                }),
            },
        ]);
    };

    const hasUnread = list.items.some((n) => !n.read_at);
    const hasRead = list.items.some((n) => n.read_at);

    const menuThen = (fn) => () => {
        setMenuOpen(false);
        fn();
    };
    const confirmClearAll = () => Alert.alert('Clear all notifications?', 'This cannot be undone.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear all', style: 'destructive', onPress: () => clear(false) },
    ]);

    let body;
    if (list.status === 'loading') body = <LoadingView />;
    else if (list.status === 'error') body = <ErrorState message={list.error} onRetry={list.reload}/>;
    else {
        body = (<FlatList data={list.items} keyExtractor={(n) => n.id} contentContainerStyle={styles.list} ItemSeparatorComponent={() => <View style={styles.separator}/>} onEndReached={list.loadMore} onEndReachedThreshold={0.4} refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={colors.primary} colors={[colors.primary]}/>} ListFooterComponent={list.loadingMore ? <ActivityIndicator style={styles.footer} color={colors.primary}/> : null} ListEmptyComponent={<EmptyState icon="notifications-outline" title="No notifications yet" message="New orders, pickups and payouts show up here."/>} renderItem={({ item }) => {
                const unread = !item.read_at;
                return (<Pressable accessibilityRole="button" accessibilityHint="Long-press to delete" onPress={() => open(item)} onLongPress={() => remove(item)} style={[styles.row, unread && styles.rowUnread]}>
                <View style={[styles.icon, unread && styles.iconUnread]}>
                  <Ionicons name={notificationIcon(item.type)} size={20} color={unread ? colors.textOnPrimary : colors.primary}/>
                </View>
                <View style={styles.text}>
                  <Text style={[styles.title, unread && styles.titleUnread]}>{item.title}</Text>
                  {item.body ? <Text style={styles.body}>{item.body}</Text> : null}
                  <Text style={styles.time}>{formatDateTime(item.created_at)}</Text>
                </View>
                {unread ? <View style={styles.dot}/> : null}
              </Pressable>);
            }}/>);
    }

    return (<SafeScreen edges={['top', 'bottom']}>
      <ScreenHeader title="Notifications" right={list.items.length ? (busy ? <ActivityIndicator color={colors.primary}/> : <IconButton icon="ellipsis-horizontal" accessibilityLabel="Notification options" onPress={() => setMenuOpen(true)}/>) : null}/>
      {body}
      <BottomSheet visible={menuOpen} title="Notifications" onClose={() => setMenuOpen(false)}>
        {hasUnread ? <Button title="Mark all as read" variant="secondary" icon="checkmark-done" onPress={menuThen(readAll)}/> : null}
        {hasRead ? <Button title="Clear read notifications" variant="secondary" icon="trash-outline" onPress={menuThen(() => clear(true))}/> : null}
        <Button title="Clear all" variant="danger" icon="trash" onPress={menuThen(confirmClearAll)}/>
        <Text style={styles.tip}>Tip: long-press a notification to delete just that one.</Text>
      </BottomSheet>
    </SafeScreen>);
}
