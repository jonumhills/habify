import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '../../constants/Colors';
import { Challenge, ChallengeLog } from '../../types';
import { getSlotsForChallenge } from '../../utils/notifications';

interface Props {
  challenge: Challenge;
  logs: ChallengeLog[];
  onToggleSlot: (slot: string, completed: boolean) => void;
  onEdit: () => void;
}

function fmt12(slot: string): string {
  const [h, m] = slot.split(':').map(Number);
  const suffix = h < 12 ? 'AM' : 'PM';
  const hour = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return m === 0 ? `${hour}:00 ${suffix}` : `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
}

function scheduleLabel(c: Challenge): string {
  if (c.scheduleType === 'interval') {
    const mins = c.intervalMinutes ?? 60;
    const label = mins < 60 ? `${mins} min` : `${mins / 60}h`;
    return `Every ${label}`;
  }
  if (c.scheduleType === 'daily') return 'Daily';
  return 'Set times';
}

function isSlotPast(slot: string): boolean {
  const [h, m] = slot.split(':').map(Number);
  const now = new Date();
  return now.getHours() > h || (now.getHours() === h && now.getMinutes() >= m);
}

const SHOW_DEFAULT = 5;

export function ChallengeCard({ challenge, logs, onToggleSlot, onEdit }: Props) {
  const [expanded, setExpanded] = useState(false);
  const slots = getSlotsForChallenge(challenge);
  const logMap: Record<string, boolean> = {};
  logs.forEach(l => { logMap[l.slot] = l.completed; });

  const done = slots.filter(s => logMap[s]).length;
  const total = slots.length;
  const pct = total > 0 ? done / total : 0;
  const allDone = done === total && total > 0;

  const visibleSlots = expanded ? slots : slots.slice(0, SHOW_DEFAULT);
  const hiddenCount = slots.length - SHOW_DEFAULT;

  return (
    <View
      style={[
        styles.card,
        { borderLeftColor: challenge.color },
        !challenge.enabled && styles.cardDisabled,
      ]}
    >
      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={[styles.emojiRing, { backgroundColor: challenge.color + '20' }]}>
          <Text style={styles.emoji}>{challenge.emoji}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>{challenge.name}</Text>
          <Text style={styles.schedule}>
            {scheduleLabel(challenge)} · {done}/{total} done
          </Text>
        </View>
        <TouchableOpacity style={styles.editBtn} onPress={onEdit} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={styles.editText}>•••</Text>
        </TouchableOpacity>
      </View>

      {/* ── Progress bar ── */}
      {total > 0 && (
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${pct * 100}%` as any, backgroundColor: challenge.color },
            ]}
          />
        </View>
      )}

      {/* ── All done badge ── */}
      {allDone && (
        <View style={[styles.doneBanner, { backgroundColor: challenge.color + '18', borderColor: challenge.color + '40' }]}>
          <Text style={[styles.doneBannerText, { color: challenge.color }]}>
            ✓ All done for today!
          </Text>
        </View>
      )}

      {/* ── Slot rows ── */}
      {!allDone && total > 0 && (
        <View style={styles.slotList}>
          {visibleSlots.map((slot, i) => {
            const isDone = !!logMap[slot];
            const isPast = isSlotPast(slot);
            const isNext = !isDone && isPast && !slots.slice(0, i).some(s => !logMap[s] && isSlotPast(s));

            return (
              <TouchableOpacity
                key={slot}
                style={[
                  styles.slotRow,
                  isDone && { backgroundColor: challenge.color + '12' },
                  i < visibleSlots.length - 1 && styles.slotRowBorder,
                ]}
                onPress={() => onToggleSlot(slot, !isDone)}
                activeOpacity={0.7}
              >
                {/* Time */}
                <View style={styles.slotLeft}>
                  {isNext && !isDone && (
                    <View style={[styles.nextDot, { backgroundColor: challenge.color }]} />
                  )}
                  <Text style={[
                    styles.slotTime,
                    isDone && { color: challenge.color, fontWeight: '700' },
                    !isPast && !isDone && { color: Colors.textDisabled },
                  ]}>
                    {fmt12(slot)}
                  </Text>
                  {isNext && (
                    <View style={[styles.nextBadge, { backgroundColor: challenge.color + '20' }]}>
                      <Text style={[styles.nextBadgeText, { color: challenge.color }]}>Next</Text>
                    </View>
                  )}
                </View>

                {/* Checkmark toggle */}
                <View
                  style={[
                    styles.check,
                    isDone
                      ? { backgroundColor: challenge.color, borderColor: challenge.color }
                      : { backgroundColor: 'transparent', borderColor: Colors.borderStrong },
                  ]}
                >
                  {isDone && <Text style={styles.checkMark}>✓</Text>}
                </View>
              </TouchableOpacity>
            );
          })}

          {/* Expand / collapse */}
          {slots.length > SHOW_DEFAULT && (
            <TouchableOpacity
              style={styles.expandRow}
              onPress={() => setExpanded(v => !v)}
            >
              <Text style={[styles.expandText, { color: challenge.color }]}>
                {expanded ? 'Show less' : `+${hiddenCount} more slots`}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface2,
    borderRadius: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    overflow: 'hidden',
  },
  cardDisabled: { opacity: 0.45 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    paddingBottom: 12,
  },
  emojiRing: {
    width: 44, height: 44, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  emoji: { fontSize: 22 },
  info: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 3 },
  schedule: { fontSize: 12, color: Colors.textMuted },
  editBtn: { padding: 4 },
  editText: { fontSize: 14, color: Colors.textDisabled, letterSpacing: 1 },

  progressTrack: {
    height: 3,
    backgroundColor: Colors.border,
    marginHorizontal: 16,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: { height: '100%', borderRadius: 2 },

  doneBanner: {
    margin: 12,
    marginTop: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  doneBannerText: { fontSize: 14, fontWeight: '700' },

  slotList: { paddingHorizontal: 16, paddingBottom: 8, paddingTop: 4 },

  slotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 2,
  },
  slotRowBorder: {
    // subtle visual grouping handled by margin/radius
  },
  slotLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  nextDot: {
    width: 7, height: 7, borderRadius: 4,
  },
  slotTime: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.text,
  },
  nextBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 4,
  },
  nextBadgeText: { fontSize: 10, fontWeight: '700' },

  check: {
    width: 28, height: 28, borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  checkMark: { fontSize: 14, color: Colors.white, fontWeight: '800' },

  expandRow: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  expandText: { fontSize: 13, fontWeight: '600' },
});
