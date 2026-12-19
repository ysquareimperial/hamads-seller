import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useLiveJob } from '@/store/liveOrdersStore';
import { colors } from '@/theme';
import { formatDateTime, formatMinor, formatPhone, shortId } from '@/utils/format';

import { canSwitch, HANDOVER, itemsLine, jobInstruction, jobStatus } from './handoverStatus';
import { styles } from './HandoverCard.styles';

/**
 * One order's handover to the Hamads warehouse.
 * `showOrder` adds the order number and items (used in the list, not on the order page);
 * then the whole card opens the order. onReady shows "Ready for pickup" when the job allows it.
 */
export function HandoverCard({ job: fetched, onSwitch, switching = false, onReady, readying = false, onOpenOrder, showOrder = false }) {
    const job = useLiveJob(fetched);
    const status = jobStatus(job);
    const method = HANDOVER[job.method];
    const other = job.method === 'rider_pickup' ? 'seller_dropoff' : 'rider_pickup';
    const instruction = jobInstruction(job);
    const opens = showOrder && !!onOpenOrder;
    return (<Pressable accessibilityRole={opens ? 'button' : undefined} disabled={!opens} onPress={onOpenOrder} style={({ pressed }) => [styles.card, opens && pressed && styles.pressed]}>
      <View style={styles.top}>
        {showOrder ? (<View style={styles.orderLink}>
            <Text style={styles.order}>{`Order #${shortId(job.seller_order_id)}`}</Text>
            {opens ? <Ionicons name="chevron-forward" size={14} color={colors.textMuted}/> : null}
          </View>) : (<Text style={styles.title}>Hamads delivery</Text>)}
        <StatusBadge text={status.text} tone={status.tone}/>
      </View>

      {showOrder ? (<Text style={styles.meta} numberOfLines={2}>{`${formatDateTime(job.created_at)} · ${itemsLine(job.items)}`}</Text>) : null}

      <View style={styles.methodRow}>
        <View style={styles.method}>
          <Ionicons name={method?.icon ?? 'help-circle-outline'} size={16} color={colors.primary}/>
          <Text style={styles.methodText}>{method?.label ?? 'Not chosen yet'}</Text>
        </View>
        {job.method === 'rider_pickup' ? (<Text style={styles.fee}>{job.pickup_fee_minor ? `Pickup fee ${formatMinor(job.pickup_fee_minor)}` : 'No pickup fee'}</Text>) : job.method === 'seller_dropoff' ? (<Text style={styles.fee}>Free</Text>) : null}
      </View>

      {instruction ? <Text style={styles.instruction}>{instruction}</Text> : null}

      {job.rider_phone && ['rider_assigned', 'collected'].includes(job.status) ? (<Pressable accessibilityRole="button" onPress={() => Linking.openURL(`tel:${job.rider_phone}`)} style={styles.call}>
          <Ionicons name="call-outline" size={16} color={colors.primary}/>
          <Text style={styles.callText}>{`${job.rider_name ?? 'Rider'} · ${formatPhone(job.rider_phone)}`}</Text>
        </Pressable>) : null}

      {job.can_mark_ready && onReady ? (<Button icon="checkmark-done" title="Ready for pickup" loading={readying} onPress={() => onReady(job)}/>) : null}
      {canSwitch(job) && onSwitch ? (<Button compact variant="secondary" icon={HANDOVER[other].icon} title={job.method ? `Switch to: ${HANDOVER[other].label}` : 'Rider pickup'} loading={switching} onPress={() => onSwitch(job, job.method ? other : 'rider_pickup')}/>) : null}
      {canSwitch(job) && onSwitch && !job.method ? (<Button compact variant="secondary" icon={HANDOVER.seller_dropoff.icon} title="I'll drop it off" disabled={switching} onPress={() => onSwitch(job, 'seller_dropoff')}/>) : null}
    </Pressable>);
}
