import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Colors } from '../../constants/Colors';
import { ChallengeCard } from '../../components/challenge/ChallengeCard';
import { AddChallengeModal } from '../../components/challenge/AddChallengeModal';
import { challengeDb as challengeStorage, challengeLogDb as challengeLogStorage } from '../../utils/db';
import { HistoryCalendar } from '../../components/shared/HistoryCalendar';
import {
  scheduleChallengeNotifications,
  cancelChallengeNotifications,
  getSlotsForChallenge,
  requestNotificationPermissions,
} from '../../utils/notifications';
import { getToday } from '../../utils/dateUtils';
import { Challenge, ChallengeLog } from '../../types';

export default function ChallengesScreen() {
  const today = getToday();

  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [allLogs, setAllLogs] = useState<ChallengeLog[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedDate, setSelectedDate] = useState(today);

  const logs = allLogs.filter(l => l.date === selectedDate);
  const activeDates = new Set(allLogs.filter(l => l.completed).map(l => l.date));
  const isViewingPast = selectedDate !== today;

  const loadData = useCallback(async () => {
    const [ch, logList] = await Promise.all([
      challengeStorage.getAll(),
      challengeLogStorage.getAll(),
    ]);
    setChallenges(ch);
    setAllLogs(logList);
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleToggleSlot = async (challenge: Challenge, slot: string, completed: boolean) => {
    const logId = `${challenge.id}_${selectedDate}_${slot.replace(':', '-')}`;
    const log: ChallengeLog = {
      id: logId,
      challengeId: challenge.id,
      date: selectedDate,
      slot,
      completed,
      completedAt: completed ? Date.now() : undefined,
    };
    await challengeLogStorage.save(log);
    setAllLogs(prev => {
      const idx = prev.findIndex(l => l.id === logId);
      if (idx >= 0) { const next = [...prev]; next[idx] = log; return next; }
      return [...prev, log];
    });
  };

  const handleSaveChallenge = async (challenge: Challenge) => {
    // Cancel old notifications before rescheduling
    if (challenge.notificationIds.length > 0) {
      await cancelChallengeNotifications(challenge.notificationIds);
    }

    let newIds: string[] = [];
    if (challenge.enabled) {
      const granted = await requestNotificationPermissions();
      if (granted) {
        newIds = await scheduleChallengeNotifications(challenge);
      }
    }

    const saved: Challenge = { ...challenge, notificationIds: newIds };
    await challengeStorage.save(saved);

    setChallenges(prev => {
      const idx = prev.findIndex(c => c.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [...prev, saved];
    });

    setShowAdd(false);
    setEditingChallenge(null);
  };

  const handleDeleteChallenge = async (id: string) => {
    const ch = challenges.find(c => c.id === id);
    if (ch?.notificationIds.length) {
      await cancelChallengeNotifications(ch.notificationIds);
    }
    await challengeStorage.delete(id);
    setChallenges(prev => prev.filter(c => c.id !== id));
    setShowAdd(false);
    setEditingChallenge(null);
  };

  const handleToggleEnabled = async (challenge: Challenge) => {
    await handleSaveChallenge({ ...challenge, enabled: !challenge.enabled });
  };

  const totalDone = logs.filter(l => l.completed).length;
  const totalSlots = challenges.reduce((sum, c) => sum + getSlotsForChallenge(c).length, 0);

  const active = challenges.filter(c => c.enabled);
  const inactive = challenges.filter(c => !c.enabled);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.challenge} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Challenges</Text>
            <Text style={styles.subtitle}>
              {challenges.length === 0
                ? 'No challenges yet'
                : `${totalDone}/${totalSlots} completed today`}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
            <TouchableOpacity
              style={[
                styles.iconBtn,
                showCalendar && { borderColor: Colors.challenge, backgroundColor: Colors.challenge + '15' },
              ]}
              onPress={() => { setShowCalendar(v => !v); if (showCalendar) setSelectedDate(today); }}
            >
              <Text style={{ fontSize: 18 }}>📅</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => { setEditingChallenge(null); setShowAdd(true); }}
            >
              <Text style={styles.addBtnText}>+ New</Text>
            </TouchableOpacity>
          </View>
        </View>

        {showCalendar && (
          <HistoryCalendar
            activeDates={activeDates}
            accentColor={Colors.challenge}
            onSelectDate={setSelectedDate}
            selectedDate={selectedDate}
            today={today}
          />
        )}

        {isViewingPast && (
          <View style={styles.pastBanner}>
            <Text style={styles.pastBannerText}>
              📅 {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </Text>
            <TouchableOpacity onPress={() => setSelectedDate(today)}>
              <Text style={[styles.pastBannerBack, { color: Colors.challenge }]}>Back to today</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Progress bar (all challenges combined) */}
        {totalSlots > 0 && (
          <View style={styles.overallProgress}>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${(totalDone / totalSlots) * 100}%` as any },
                ]}
              />
            </View>
            <Text style={styles.progressLabel}>
              {Math.round((totalDone / totalSlots) * 100)}%
            </Text>
          </View>
        )}

        {/* Empty state */}
        {challenges.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🎯</Text>
            <Text style={styles.emptyTitle}>Start a challenge</Text>
            <Text style={styles.emptyDesc}>
              Set a recurring reminder to build habits — drink water, stretch, breathe. Track every check-in throughout the day.
            </Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => { setEditingChallenge(null); setShowAdd(true); }}
            >
              <Text style={styles.emptyBtnText}>Create my first challenge</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Active challenges */}
        {active.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Active</Text>
            {active.map(c => (
              <ChallengeCard
                key={c.id}
                challenge={c}
                logs={logs.filter(l => l.challengeId === c.id)}
                onToggleSlot={(slot, completed) => handleToggleSlot(c, slot, completed)}
                onEdit={() => { setEditingChallenge(c); setShowAdd(true); }}
              />
            ))}
          </>
        )}

        {/* Paused challenges */}
        {inactive.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: active.length > 0 ? 12 : 0 }]}>Paused</Text>
            {inactive.map(c => (
              <ChallengeCard
                key={c.id}
                challenge={c}
                logs={logs.filter(l => l.challengeId === c.id)}
                onToggleSlot={(slot, completed) => handleToggleSlot(c, slot, completed)}
                onEdit={() => { setEditingChallenge(c); setShowAdd(true); }}
              />
            ))}
          </>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      <AddChallengeModal
        visible={showAdd}
        editing={editingChallenge}
        onSave={handleSaveChallenge}
        onDelete={handleDeleteChallenge}
        onClose={() => { setShowAdd(false); setEditingChallenge(null); }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  title: { fontSize: 28, fontWeight: '800', color: Colors.text, marginBottom: 4 },
  subtitle: { fontSize: 15, color: Colors.textMuted },
  addBtn: {
    backgroundColor: Colors.challenge + '20',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.challenge,
    marginTop: 4,
  },
  addBtnText: { fontSize: 14, fontWeight: '700', color: Colors.challenge },
  overallProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 24,
  },
  progressTrack: {
    flex: 1, height: 6, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden',
  },
  progressFill: {
    height: '100%', backgroundColor: Colors.challenge, borderRadius: 3,
  },
  progressLabel: { fontSize: 13, color: Colors.challenge, fontWeight: '700', minWidth: 36 },
  sectionTitle: {
    fontSize: 13, fontWeight: '700', color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyEmoji: { fontSize: 52, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: Colors.text, marginBottom: 8 },
  emptyDesc: {
    fontSize: 14, color: Colors.textMuted, textAlign: 'center',
    lineHeight: 21, marginBottom: 28,
  },
  emptyBtn: {
    backgroundColor: Colors.challenge,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
  },
  emptyBtnText: { fontSize: 15, fontWeight: '700', color: Colors.white },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
  },
  pastBanner: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 12, borderRadius: 12, borderWidth: 1,
    borderColor: Colors.challenge + '40', backgroundColor: Colors.challenge + '10',
    marginBottom: 16,
  },
  pastBannerText: { fontSize: 13, fontWeight: '600', color: Colors.challenge },
  pastBannerBack: { fontSize: 13, fontWeight: '700' },
});
