import { router } from 'expo-router';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';

import { ChipRow } from '@/components/ui/ChipRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { IconButton } from '@/components/ui/IconButton';
import { LoadingView } from '@/components/ui/LoadingView';
import { SafeScreen } from '@/components/ui/SafeScreen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useFilterParam } from '@/hooks/useFilterParam';
import { usePagedList } from '@/hooks/usePagedList';
import { useRefreshStore } from '@/store/refreshStore';
import { colors } from '@/theme';

import { HandoverCard } from './HandoverCard';
import { handoverService } from './handoverService';
import { PICKUP_FILTERS } from './handoverStatus';
import { styles } from './PickupsScreen.styles';
import { useSwitchHandover } from './useSwitchHandover';

/** GET /seller/market/pickups: how each paid order reaches the Hamads warehouse. */
export function PickupsScreen() {
    const [status, setStatus] = useFilterParam('status', PICKUP_FILTERS.map((f) => f.value).filter(Boolean));
    const version = useRefreshStore((s) => s.orders);
    const list = usePagedList((page) => handoverService.pickups({ stage: status, ...page }), [status, version]);
    const { switchTo, switchingId, markReady, readyingId } = useSwitchHandover((updated) => list.setItems((items) => items.map((j) => (j.id === updated.id ? updated : j))));

    let body;
    if (list.status === 'loading') body = <LoadingView />;
    else if (list.status === 'error') body = <ErrorState message={list.error} onRetry={list.reload}/>;
    else {
        body = (<FlatList data={list.items} keyExtractor={(j) => j.id} contentContainerStyle={styles.list} renderItem={({ item }) => (<HandoverCard job={item} showOrder onOpenOrder={() => router.push(`/store/orders/${item.seller_order_id}`)} onSwitch={switchTo} switching={switchingId === item.id} onReady={markReady} readying={readyingId === item.id}/>)} ItemSeparatorComponent={() => <View style={styles.separator}/>} onEndReached={list.loadMore} onEndReachedThreshold={0.4} refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={colors.primary} colors={[colors.primary]}/>} ListFooterComponent={list.loadingMore ? <ActivityIndicator style={styles.footer} color={colors.primary}/> : null} ListEmptyComponent={<EmptyState icon="cube-outline" title="Nothing to hand over" message={status ? 'Orders with this status show here.' : 'Paid orders show here with how they reach the warehouse.'}/>}/>);
    }

    return (<SafeScreen edges={['top', 'bottom']}>
      <ScreenHeader title="Handover" subtitle={list.total !== null ? `${list.total} orders` : undefined} right={<IconButton icon="settings-outline" accessibilityLabel="Handover setting" onPress={() => router.push('/store/handover')}/>}/>
      <ChipRow options={PICKUP_FILTERS} value={status} onChange={setStatus}/>
      {body}
    </SafeScreen>);
}
