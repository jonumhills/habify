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
import { DEFAULT_EXERCISES } from '../../constants/exercises';
import { HistoryCalendar } from '../../components/shared/HistoryCalendar';
import { ExerciseCard } from '../../components/exercise/ExerciseCard';
import { AddExerciseModal } from '../../components/exercise/AddExerciseModal';
import { ExerciseSettingsModal } from '../../components/exercise/ExerciseSettingsModal';
import {
  exerciseDb as exerciseStorage,
  exerciseLogDb as exerciseLogStorage,
  exerciseSettingsDb as exerciseSettingsStorage,
} from '../../utils/db';
import {
  scheduleExerciseReminders,
  cancelExerciseReminders,
  requestNotificationPermissions,
} from '../../utils/notifications';
import { getToday } from '../../utils/dateUtils';
import { Exercise, ExerciseLog, ExerciseSettings } from '../../types';

export default function ExerciseScreen() {
  const today = getToday();

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [allLogs, setAllLogs] = useState<ExerciseLog[]>([]);
  const [settings, setSettings] = useState<ExerciseSettings>({
    enabled: true, intervalMinutes: 60, startHour: 9, endHour: 18, notificationIds: [],
  });
  const [showAdd, setShowAdd] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedDate, setSelectedDate] = useState(today);

  const logs = allLogs.filter(l => l.date === selectedDate);
  const activeDates = new Set(allLogs.map(l => l.date));
  const isViewingPast = selectedDate !== today;

  const loadData = useCallback(async () => {
    await exerciseStorage.initDefaults(DEFAULT_EXERCISES);
    const [exList, logList, s] = await Promise.all([
      exerciseStorage.getAll(),
      exerciseLogStorage.getAll(),
      exerciseSettingsStorage.get(),
    ]);
    setExercises(exList);
    setAllLogs(logList);
    setSettings(s);
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleMarkDone = async (exercise: Exercise) => {
    const existing = allLogs.find(l => l.exerciseId === exercise.id && l.date === selectedDate);
    const updated: ExerciseLog = {
      id: `${selectedDate}_${exercise.id}`,
      exerciseId: exercise.id,
      date: selectedDate,
      count: (existing?.count ?? 0) + 1,
      lastDoneAt: Date.now(),
    };
    await exerciseLogStorage.save(updated);
    setAllLogs(prev => {
      const idx = prev.findIndex(l => l.exerciseId === exercise.id && l.date === selectedDate);
      if (idx >= 0) { const next = [...prev]; next[idx] = updated; return next; }
      return [...prev, updated];
    });
  };

  const handleSaveExercise = async (exercise: Exercise) => {
    await exerciseStorage.save(exercise);
    setExercises(prev => {
      const idx = prev.findIndex(e => e.id === exercise.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = exercise;
        return next;
      }
      return [...prev, exercise];
    });
    setShowAdd(false);
    setEditingExercise(null);
  };

  const handleDeleteExercise = async (id: string) => {
    await exerciseStorage.delete(id);
    setExercises(prev => prev.filter(e => e.id !== id));
    setShowAdd(false);
    setEditingExercise(null);
  };

  const handleSaveSettings = async (newSettings: ExerciseSettings) => {
    // Cancel existing and reschedule
    if (newSettings.notificationIds.length > 0) {
      await cancelExerciseReminders(newSettings.notificationIds);
    }

    let ids: string[] = [];
    if (newSettings.enabled) {
      const granted = await requestNotificationPermissions();
      if (granted) {
        ids = await scheduleExerciseReminders(
          newSettings.intervalMinutes,
          newSettings.startHour,
          newSettings.endHour,
        );
      }
    }

    const saved: ExerciseSettings = { ...newSettings, notificationIds: ids };
    await exerciseSettingsStorage.save(saved);
    setSettings(saved);
    setShowSettings(false);
  };

  const defaultExercises = exercises.filter(e => !e.isCustom);
  const customExercises = exercises.filter(e => e.isCustom);

  const totalDone = allLogs.filter(l => l.date === today).reduce((sum, l) => sum + l.count, 0);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.exercise} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Exercise</Text>
            <Text style={styles.subtitle}>
              {totalDone > 0 ? `${totalDone} sets done today` : 'No sets done yet'}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.iconBtn, showCalendar && { borderColor: Colors.exercise, backgroundColor: Colors.exercise + '15' }]}
              onPress={() => { setShowCalendar(v => !v); if (showCalendar) setSelectedDate(today); }}
            >
              <Text style={styles.iconBtnText}>📅</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconBtn, settings.enabled && styles.iconBtnOn]}
              onPress={() => setShowSettings(true)}
            >
              <Text style={styles.iconBtnText}>⚙️</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.addBtn} onPress={() => setShowAdd(true)}>
              <Text style={styles.addBtnText}>+ Add</Text>
            </TouchableOpacity>
          </View>
        </View>

        {showCalendar && (
          <HistoryCalendar
            activeDates={activeDates}
            accentColor={Colors.exercise}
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
              <Text style={[styles.pastBannerBack, { color: Colors.exercise }]}>Back to today</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Reminder status pill */}
        <TouchableOpacity
          style={[styles.reminderPill, settings.enabled ? styles.reminderPillOn : styles.reminderPillOff]}
          onPress={() => setShowSettings(true)}
          activeOpacity={0.75}
        >
          <Text style={[styles.reminderText, settings.enabled && styles.reminderTextOn]}>
            {settings.enabled
              ? `💪 Reminders on — every ${settings.intervalMinutes < 60 ? `${settings.intervalMinutes}m` : `${settings.intervalMinutes / 60}h`} (${formatHour(settings.startHour)}–${formatHour(settings.endHour)})`
              : '🔕 Reminders off — tap to configure'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Exercises</Text>

        {defaultExercises.map(ex => (
          <ExerciseCard
            key={ex.id}
            exercise={ex}
            log={logs.find(l => l.exerciseId === ex.id)}
            onMarkDone={() => handleMarkDone(ex)}
          />
        ))}

        {customExercises.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 8 }]}>Your Exercises</Text>
            {customExercises.map(ex => (
              <ExerciseCard
                key={ex.id}
                exercise={ex}
                log={logs.find(l => l.exerciseId === ex.id)}
                onMarkDone={() => handleMarkDone(ex)}
                onEdit={() => { setEditingExercise(ex); setShowAdd(true); }}
              />
            ))}
          </>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      <AddExerciseModal
        visible={showAdd}
        editing={editingExercise}
        onSave={handleSaveExercise}
        onDelete={handleDeleteExercise}
        onClose={() => { setShowAdd(false); setEditingExercise(null); }}
      />

      <ExerciseSettingsModal
        visible={showSettings}
        settings={settings}
        onSave={handleSaveSettings}
        onClose={() => setShowSettings(false)}
      />
    </SafeAreaView>
  );
}

function formatHour(h: number): string {
  if (h === 0) return '12am';
  if (h < 12) return `${h}am`;
  if (h === 12) return '12pm';
  return `${h - 12}pm`;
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
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1, borderColor: Colors.border,
  },
  iconBtnOn: { borderColor: Colors.exercise, backgroundColor: Colors.exercise + '15' },
  iconBtnText: { fontSize: 18 },
  addBtn: {
    backgroundColor: Colors.exercise + '20',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.exercise,
  },
  addBtnText: { fontSize: 14, fontWeight: '700', color: Colors.exercise },
  reminderPill: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 24,
  },
  reminderPillOn: {
    backgroundColor: Colors.exercise + '10',
    borderColor: Colors.exercise + '40',
  },
  reminderPillOff: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
  },
  reminderText: { fontSize: 13, color: Colors.textMuted, fontWeight: '500' },
  reminderTextOn: { color: Colors.exercise },
  sectionTitle: {
    fontSize: 13, fontWeight: '700', color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: 14,
  },
  pastBanner: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 12, borderRadius: 12, borderWidth: 1,
    borderColor: Colors.exercise + '40', backgroundColor: Colors.exercise + '10',
    marginBottom: 16,
  },
  pastBannerText: { fontSize: 13, fontWeight: '600', color: Colors.exercise },
  pastBannerBack: { fontSize: 13, fontWeight: '700' },
});
