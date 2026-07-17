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
import { Alert } from 'react-native';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { PRACTICES, PracticeDefinition } from '../../constants/practices';
import { PracticeCard } from '../../components/practice/PracticeCard';
import { ScoreModal } from '../../components/practice/ScoreModal';
import { AddPracticeModal } from '../../components/practice/AddPracticeModal';
import { CalendarView } from '../../components/practice/CalendarView';
import { DayEditSheet } from '../../components/practice/DayEditSheet';
import { practiceDb as practiceStorage, customPracticeDb as customPracticeStorage } from '../../utils/db';
import { getToday, getTodayLabel } from '../../utils/dateUtils';
import { PracticeScore } from '../../types';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Morning Check-in';
  if (h < 17) return 'Afternoon Check-in';
  return 'Evening Check-in';
}

function calcStreak(allScores: PracticeScore[], practiceIds: string[], today: string): number {
  let streak = 0;
  const d = new Date(today + 'T00:00:00');
  for (let i = 0; i < 365; i++) {
    const dateStr = d.toISOString().split('T')[0];
    const scored = new Set(allScores.filter(s => s.date === dateStr).map(s => s.topic));
    if (!practiceIds.every(id => scored.has(id))) break;
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export default function PracticeScreen() {
  const today = getToday();
  const { signOut } = useAuth();

  const handleSignOut = () => {
    Alert.alert('Sign out', 'Sign out of Habify?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
    ]);
  };

  const [allScores, setAllScores] = useState<PracticeScore[]>([]);
  const [todayScores, setTodayScores] = useState<Record<string, number>>({});
  const [customPractices, setCustomPractices] = useState<PracticeDefinition[]>([]);
  const [selectedPractice, setSelectedPractice] = useState<PracticeDefinition | null>(null);
  const [editingDate, setEditingDate] = useState<string>(today);
  const [showAdd, setShowAdd] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showDaySheet, setShowDaySheet] = useState(false);
  const [calendarSelectedDate, setCalendarSelectedDate] = useState(today);
  const [refreshing, setRefreshing] = useState(false);

  const allPractices = [...PRACTICES, ...customPractices];
  const streak = calcStreak(allScores, allPractices.map(p => p.id), today);
  const scored = allPractices.filter(p => todayScores[p.id] !== undefined).length;
  const allScoredToday = scored === allPractices.length && allPractices.length > 0;

  const loadData = useCallback(async () => {
    const [scores, custom] = await Promise.all([
      practiceStorage.getAll(),
      customPracticeStorage.getAll(),
    ]);
    setAllScores(scores);
    const map: Record<string, number> = {};
    scores.filter(s => s.date === today).forEach(s => { map[s.topic] = s.score; });
    setTodayScores(map);
    setCustomPractices(custom);
  }, [today]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleCalendarDateSelect = (date: string) => {
    setCalendarSelectedDate(date);
    setEditingDate(date);
    setShowDaySheet(true);
  };

  // Used for today's practices only
  const handleSaveScore = async (score: number) => {
    if (!selectedPractice) return;
    const entry: PracticeScore = {
      id: `${today}_${selectedPractice.id}`,
      date: today,
      topic: selectedPractice.id,
      score,
      timestamp: Date.now(),
    };
    await practiceStorage.save(entry);
    const updated = await practiceStorage.getAll();
    setAllScores(updated);
    const map: Record<string, number> = {};
    updated.filter(s => s.date === today).forEach(s => { map[s.topic] = s.score; });
    setTodayScores(map);
    setSelectedPractice(null);
  };

  // Used by DayEditSheet for past-date saves
  const handleSheetSaveScore = async (entry: PracticeScore) => {
    await practiceStorage.save(entry);
    const updated = await practiceStorage.getAll();
    setAllScores(updated);
    const map: Record<string, number> = {};
    updated.filter(s => s.date === today).forEach(s => { map[s.topic] = s.score; });
    setTodayScores(map);
  };

  const handleAddPractice = async (practice: PracticeDefinition) => {
    await customPracticeStorage.save(practice);
    setCustomPractices(prev => [...prev, practice]);
    setShowAdd(false);
  };

  const handleDeleteCustom = async (id: string) => {
    await customPracticeStorage.delete(id);
    setCustomPractices(prev => prev.filter(p => p.id !== id));
  };

  const daySheetScores = allScores.filter(s => s.date === editingDate);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.primary} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.date}>{getTodayLabel()}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.iconBtn} onPress={handleSignOut}>
              <Text style={styles.iconBtnText}>👤</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconBtn, showCalendar && styles.iconBtnActive]}
              onPress={() => setShowCalendar(v => !v)}
            >
              <Text style={styles.iconBtnText}>📅</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.addBtn} onPress={() => setShowAdd(true)}>
              <Text style={styles.addBtnText}>+ Add</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Streak + progress row */}
        <View style={styles.streakRow}>
          {streak > 0 ? (
            <View style={styles.streakBadge}>
              <Text style={styles.streakFire}>🔥</Text>
              <Text style={styles.streakCount}>{streak}</Text>
              <Text style={styles.streakLabel}>{streak === 1 ? 'day streak' : 'day streak'}</Text>
            </View>
          ) : (
            <View style={styles.streakBadge}>
              <Text style={styles.streakLabel}>Start your streak today</Text>
            </View>
          )}
          <View style={styles.progressPill}>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: allPractices.length > 0 ? `${(scored / allPractices.length) * 100}%` as any : '0%' },
                ]}
              />
            </View>
            <Text style={styles.progressText}>{scored}/{allPractices.length}</Text>
          </View>
        </View>

        {/* All done celebration */}
        {allScoredToday && (
          <View style={styles.celebrationCard}>
            <Text style={styles.celebrationEmoji}>🎉</Text>
            <View>
              <Text style={styles.celebrationTitle}>All done!</Text>
              <Text style={styles.celebrationSub}>
                {streak > 0 ? `${streak} day streak — keep it going!` : 'Great work today.'}
              </Text>
            </View>
          </View>
        )}

        {/* Calendar */}
        {showCalendar && (
          <CalendarView
            scores={allScores}
            onSelectDate={handleCalendarDateSelect}
            selectedDate={calendarSelectedDate}
            today={today}
          />
        )}

        <Text style={styles.sectionTitle}>Today's Practices</Text>

        {PRACTICES.map(practice => (
          <PracticeCard
            key={practice.id}
            practice={practice}
            score={todayScores[practice.id]}
            isToday={true}
            onPress={() => {
              setEditingDate(today);
              setSelectedPractice(practice);
            }}
          />
        ))}

        {customPractices.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 8 }]}>Your Practices</Text>
            {customPractices.map(practice => (
              <PracticeCard
                key={practice.id}
                practice={practice}
                score={todayScores[practice.id]}
                isToday={true}
                isCustom
                onPress={() => {
                  setEditingDate(today);
                  setSelectedPractice(practice);
                }}
                onDelete={() => handleDeleteCustom(practice.id)}
              />
            ))}
          </>
        )}

        <View style={styles.note}>
          <Text style={styles.noteText}>
            Tap 📅 to open the calendar and edit any past day's scores.
          </Text>
        </View>
      </ScrollView>

      {/* Score modal — used for both today + past date edits */}
      {selectedPractice && (
        <ScoreModal
          visible={true}
          practice={selectedPractice}
          existingScore={
            allScores.find(s => s.date === editingDate && s.topic === selectedPractice.id)?.score
          }
          onSave={handleSaveScore}
          onClose={() => setSelectedPractice(null)}
        />
      )}

      {/* Day edit sheet — stays open until user taps Done */}
      <DayEditSheet
        visible={showDaySheet}
        date={editingDate}
        practices={allPractices}
        scores={daySheetScores}
        onSaveScore={handleSheetSaveScore}
        onClose={() => setShowDaySheet(false)}
      />

      <AddPracticeModal
        visible={showAdd}
        onSave={handleAddPractice}
        onClose={() => setShowAdd(false)}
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
    marginBottom: 20,
  },
  greeting: { fontSize: 26, fontWeight: '800', color: Colors.text, marginBottom: 3 },
  date: { fontSize: 14, color: Colors.textMuted },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surface2, borderWidth: 1, borderColor: Colors.border,
  },
  iconBtnActive: { backgroundColor: Colors.primary + '20', borderColor: Colors.primary },
  iconBtnText: { fontSize: 18 },
  addBtn: {
    backgroundColor: Colors.primary + '18', paddingHorizontal: 16,
    paddingVertical: 10, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.primary,
  },
  addBtnText: { fontSize: 14, fontWeight: '700', color: Colors.primary },

  // Streak + progress
  streakRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 20,
  },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  streakFire: { fontSize: 22 },
  streakCount: { fontSize: 28, fontWeight: '900', color: Colors.analytics },
  streakLabel: { fontSize: 13, color: Colors.textMuted, fontWeight: '500' },
  progressPill: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  progressTrack: { width: 80, height: 5, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 3 },
  progressText: { fontSize: 13, color: Colors.textMuted, fontWeight: '600' },

  // Celebration
  celebrationCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: Colors.primary + '14', borderRadius: 16,
    padding: 16, marginBottom: 20, borderWidth: 1, borderColor: Colors.primary + '40',
  },
  celebrationEmoji: { fontSize: 32 },
  celebrationTitle: { fontSize: 17, fontWeight: '800', color: Colors.text, marginBottom: 2 },
  celebrationSub: { fontSize: 13, color: Colors.textMuted },

  sectionTitle: {
    fontSize: 11, fontWeight: '700', color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 12,
  },
  note: {
    marginTop: 16, padding: 16, backgroundColor: Colors.surface2,
    borderRadius: 14, borderWidth: 1, borderColor: Colors.border,
  },
  noteText: { fontSize: 13, color: Colors.textDisabled, textAlign: 'center', lineHeight: 18 },
});
