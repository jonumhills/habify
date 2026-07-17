import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView,
  TouchableOpacity, Alert, RefreshControl,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Colors } from '../../constants/Colors';

// Challenges
import { ChallengeCard } from '../../components/challenge/ChallengeCard';
import { AddChallengeModal } from '../../components/challenge/AddChallengeModal';
import { challengeDb as challengeStorage, challengeLogDb as challengeLogStorage } from '../../utils/db';
import {
  scheduleChallengeNotifications, cancelChallengeNotifications,
  getSlotsForChallenge, requestNotificationPermissions,
} from '../../utils/notifications';

// Exercise
import { DEFAULT_EXERCISES } from '../../constants/exercises';
import { ExerciseCard } from '../../components/exercise/ExerciseCard';
import { AddExerciseModal } from '../../components/exercise/AddExerciseModal';
import { ExerciseSettingsModal } from '../../components/exercise/ExerciseSettingsModal';
import {
  exerciseDb as exerciseStorage, exerciseLogDb as exerciseLogStorage,
  exerciseSettingsDb as exerciseSettingsStorage,
  medicineDb as medicineStorage, medicineLogDb as medicineLogStorage,
} from '../../utils/db';
import {
  scheduleExerciseReminders, cancelExerciseReminders,
  scheduleMedicineReminders, cancelMedicineReminders,
} from '../../utils/notifications';

// Medicine
import { MedicineCard } from '../../components/medicine/MedicineCard';
import { AddMedicineModal } from '../../components/medicine/AddMedicineModal';
import { HistoryCalendar } from '../../components/shared/HistoryCalendar';
import { getToday } from '../../utils/dateUtils';
import { Challenge, ChallengeLog, Exercise, ExerciseLog, ExerciseSettings, Medicine, MedicineLog } from '../../types';

type HabitTab = 'challenges' | 'exercise' | 'medicine';

function formatHour(h: number): string {
  if (h === 0) return '12am';
  if (h < 12) return `${h}am`;
  if (h === 12) return '12pm';
  return `${h - 12}pm`;
}

const TIME_SECTIONS = [
  { key: 'Morning', emoji: '🌅', range: '12 AM – 12 PM' },
  { key: 'Afternoon', emoji: '☀️', range: '12 PM – 5 PM' },
  { key: 'Evening', emoji: '🌇', range: '5 PM – 9 PM' },
  { key: 'Night', emoji: '🌙', range: '9 PM+' },
  { key: 'Anytime', emoji: '💊', range: 'No reminder' },
] as const;

function getMedSection(med: Medicine): string {
  if (!med.reminderTimes.length) return 'Anytime';
  const h = parseInt([...med.reminderTimes].sort()[0].split(':')[0], 10);
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  if (h < 21) return 'Evening';
  return 'Night';
}

export default function HabitsScreen() {
  const today = getToday();
  const [activeTab, setActiveTab] = useState<HabitTab>('challenges');
  const [refreshing, setRefreshing] = useState(false);

  // ── Challenges state ────────────────────────────────────────────────────
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [chLogs, setChLogs] = useState<ChallengeLog[]>([]);
  const [showAddChallenge, setShowAddChallenge] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(null);
  const [chShowCalendar, setChShowCalendar] = useState(false);
  const [chSelectedDate, setChSelectedDate] = useState(today);

  const chLogsForDate = chLogs.filter(l => l.date === chSelectedDate);
  const chActiveDates = new Set(chLogs.filter(l => l.completed).map(l => l.date));
  const chIsViewingPast = chSelectedDate !== today;

  // ── Exercise state ──────────────────────────────────────────────────────
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [exLogs, setExLogs] = useState<ExerciseLog[]>([]);
  const [exSettings, setExSettings] = useState<ExerciseSettings>({
    enabled: true, intervalMinutes: 60, startHour: 9, endHour: 18, notificationIds: [],
  });
  const [showAddExercise, setShowAddExercise] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [showExSettings, setShowExSettings] = useState(false);
  const [exShowCalendar, setExShowCalendar] = useState(false);
  const [exSelectedDate, setExSelectedDate] = useState(today);

  const exLogsForDate = exLogs.filter(l => l.date === exSelectedDate);
  const exActiveDates = new Set(exLogs.map(l => l.date));
  const exIsViewingPast = exSelectedDate !== today;

  // ── Medicine state ──────────────────────────────────────────────────────
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [medLogs, setMedLogs] = useState<MedicineLog[]>([]);
  const [showAddMedicine, setShowAddMedicine] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null);
  const [medShowCalendar, setMedShowCalendar] = useState(false);
  const [medSelectedDate, setMedSelectedDate] = useState(today);

  const medLogsForDate = medLogs.filter(l => l.date === medSelectedDate);
  const medLogMap: Record<string, MedicineLog> = {};
  medLogsForDate.forEach(l => { medLogMap[l.medicineId] = l; });
  const medActiveDates = new Set(medLogs.map(l => l.date));
  const medIsViewingPast = medSelectedDate !== today;

  // ── Load all data ────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    await exerciseStorage.initDefaults(DEFAULT_EXERCISES);
    const [ch, chl, ex, exl, exs, meds, medl] = await Promise.all([
      challengeStorage.getAll(), challengeLogStorage.getAll(),
      exerciseStorage.getAll(), exerciseLogStorage.getAll(),
      exerciseSettingsStorage.get(),
      medicineStorage.getAll(), medicineLogStorage.getAll(),
    ]);
    setChallenges(ch); setChLogs(chl);
    setExercises(ex); setExLogs(exl); setExSettings(exs);
    setMedicines(meds); setMedLogs(medl);
  }, []);

  useFocusEffect(useCallback(() => {
    loadData();
    requestNotificationPermissions();
  }, [loadData]));

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // ── Challenge handlers ───────────────────────────────────────────────────
  const handleToggleSlot = async (challenge: Challenge, slot: string, completed: boolean) => {
    const logId = `${challenge.id}_${chSelectedDate}_${slot.replace(':', '-')}`;
    const log: ChallengeLog = {
      id: logId, challengeId: challenge.id, date: chSelectedDate, slot, completed,
      completedAt: completed ? Date.now() : undefined,
    };
    await challengeLogStorage.save(log);
    setChLogs(prev => {
      const idx = prev.findIndex(l => l.id === logId);
      if (idx >= 0) { const next = [...prev]; next[idx] = log; return next; }
      return [...prev, log];
    });
  };

  const handleSaveChallenge = async (challenge: Challenge) => {
    if (challenge.notificationIds.length > 0) await cancelChallengeNotifications(challenge.notificationIds);
    let newIds: string[] = [];
    if (challenge.enabled) {
      const granted = await requestNotificationPermissions();
      if (granted) newIds = await scheduleChallengeNotifications(challenge);
    }
    const saved: Challenge = { ...challenge, notificationIds: newIds };
    await challengeStorage.save(saved);
    setChallenges(prev => {
      const idx = prev.findIndex(c => c.id === saved.id);
      if (idx >= 0) { const next = [...prev]; next[idx] = saved; return next; }
      return [...prev, saved];
    });
    setShowAddChallenge(false); setEditingChallenge(null);
  };

  const handleDeleteChallenge = async (id: string) => {
    const ch = challenges.find(c => c.id === id);
    if (ch?.notificationIds.length) await cancelChallengeNotifications(ch.notificationIds);
    await challengeStorage.delete(id);
    setChallenges(prev => prev.filter(c => c.id !== id));
    setShowAddChallenge(false); setEditingChallenge(null);
  };

  // ── Exercise handlers ────────────────────────────────────────────────────
  const handleMarkDone = async (exercise: Exercise) => {
    const existing = exLogs.find(l => l.exerciseId === exercise.id && l.date === exSelectedDate);
    const updated: ExerciseLog = {
      id: `${exSelectedDate}_${exercise.id}`, exerciseId: exercise.id,
      date: exSelectedDate, count: (existing?.count ?? 0) + 1, lastDoneAt: Date.now(),
    };
    await exerciseLogStorage.save(updated);
    setExLogs(prev => {
      const idx = prev.findIndex(l => l.exerciseId === exercise.id && l.date === exSelectedDate);
      if (idx >= 0) { const next = [...prev]; next[idx] = updated; return next; }
      return [...prev, updated];
    });
  };

  const handleSaveExercise = async (exercise: Exercise) => {
    await exerciseStorage.save(exercise);
    setExercises(prev => {
      const idx = prev.findIndex(e => e.id === exercise.id);
      if (idx >= 0) { const next = [...prev]; next[idx] = exercise; return next; }
      return [...prev, exercise];
    });
    setShowAddExercise(false); setEditingExercise(null);
  };

  const handleDeleteExercise = async (id: string) => {
    await exerciseStorage.delete(id);
    setExercises(prev => prev.filter(e => e.id !== id));
    setShowAddExercise(false); setEditingExercise(null);
  };

  const handleSaveExSettings = async (s: ExerciseSettings) => {
    if (s.notificationIds.length > 0) await cancelExerciseReminders(s.notificationIds);
    let ids: string[] = [];
    if (s.enabled) {
      const granted = await requestNotificationPermissions();
      if (granted) ids = await scheduleExerciseReminders(s.intervalMinutes, s.startHour, s.endHour);
    }
    const saved = { ...s, notificationIds: ids };
    await exerciseSettingsStorage.save(saved);
    setExSettings(saved); setShowExSettings(false);
  };

  // ── Medicine handlers ────────────────────────────────────────────────────
  const handleToggleTaken = async (medicine: Medicine) => {
    const existing = medLogMap[medicine.id];
    const newLog: MedicineLog = {
      id: existing?.id ?? `${medSelectedDate}_${medicine.id}`,
      medicineId: medicine.id, date: medSelectedDate,
      taken: !(existing?.taken ?? false), takenAt: Date.now(),
    };
    await medicineLogStorage.save(newLog);
    setMedLogs(prev => {
      const idx = prev.findIndex(l => l.medicineId === medicine.id && l.date === medSelectedDate);
      return idx >= 0 ? prev.map((l, i) => i === idx ? newLog : l) : [...prev, newLog];
    });
  };

  const handleAddMedicine = async (data: Omit<Medicine, 'id' | 'createdAt' | 'notificationIds'>) => {
    const id = Date.now().toString();
    let notificationIds: string[] = [];
    const hasPermission = await requestNotificationPermissions();
    if (hasPermission && data.reminderTimes.length > 0) {
      const tempMed: Medicine = { ...data, id, createdAt: Date.now(), notificationIds: [] };
      notificationIds = await scheduleMedicineReminders(tempMed);
    }
    await medicineStorage.save({ ...data, id, createdAt: Date.now(), notificationIds });
    await loadData();
    setShowAddMedicine(false);
  };

  const handleEditMedicine = async (data: Omit<Medicine, 'id' | 'createdAt' | 'notificationIds'>) => {
    if (!editingMedicine) return;
    if (editingMedicine.notificationIds.length > 0) await cancelMedicineReminders(editingMedicine.notificationIds);
    let notificationIds: string[] = [];
    const hasPermission = await requestNotificationPermissions();
    if (hasPermission && data.reminderTimes.length > 0) {
      const tempMed: Medicine = { ...data, id: editingMedicine.id, createdAt: editingMedicine.createdAt, notificationIds: [] };
      notificationIds = await scheduleMedicineReminders(tempMed);
    }
    await medicineStorage.save({ ...data, id: editingMedicine.id, createdAt: editingMedicine.createdAt, notificationIds });
    await loadData();
    setEditingMedicine(null);
  };

  const handleDeleteMedicine = (medicine: Medicine) => {
    Alert.alert('Delete Medicine', `Remove ${medicine.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          if (medicine.notificationIds.length > 0) await cancelMedicineReminders(medicine.notificationIds);
          await medicineStorage.delete(medicine.id);
          await loadData();
        },
      },
    ]);
  };

  // ── Derived values ───────────────────────────────────────────────────────
  const chActive = challenges.filter(c => c.enabled);
  const chInactive = challenges.filter(c => !c.enabled);
  const chTotalDone = chLogsForDate.filter(l => l.completed).length;
  const chTotalSlots = challenges.reduce((sum, c) => sum + getSlotsForChallenge(c).length, 0);
  const exTotalToday = exLogs.filter(l => l.date === today).reduce((sum, l) => sum + l.count, 0);
  const medTaken = medicines.filter(m => medLogMap[m.id]?.taken).length;

  const TAB_DEFS: { key: HabitTab; emoji: string; label: string; color: string }[] = [
    { key: 'challenges', emoji: '🎯', label: 'Challenges', color: Colors.challenge },
    { key: 'exercise', emoji: '💪', label: 'Exercise', color: Colors.exercise },
    { key: 'medicine', emoji: '💊', label: 'Medicine', color: Colors.medicine },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.challenge} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Habits</Text>
        </View>

        {/* Sub-tab bar */}
        <View style={styles.subTabBar}>
          {TAB_DEFS.map(t => (
            <TouchableOpacity
              key={t.key}
              style={[
                styles.subTab,
                activeTab === t.key && { backgroundColor: t.color + '20', borderColor: t.color },
              ]}
              onPress={() => setActiveTab(t.key)}
            >
              <Text style={styles.subTabEmoji}>{t.emoji}</Text>
              <Text style={[styles.subTabText, activeTab === t.key && { color: t.color, fontWeight: '700' }]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ══════════ CHALLENGES ══════════ */}
        {activeTab === 'challenges' && (
          <>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>
                  {challenges.length === 0 ? 'No challenges yet' : `${chTotalDone}/${chTotalSlots} completed today`}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  style={[styles.iconBtn, chShowCalendar && { borderColor: Colors.challenge, backgroundColor: Colors.challenge + '15' }]}
                  onPress={() => { setChShowCalendar(v => !v); if (chShowCalendar) setChSelectedDate(today); }}
                >
                  <Text style={styles.iconBtnText}>📅</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.addBtn, { backgroundColor: Colors.challenge + '20', borderColor: Colors.challenge }]}
                  onPress={() => { setEditingChallenge(null); setShowAddChallenge(true); }}
                >
                  <Text style={[styles.addBtnText, { color: Colors.challenge }]}>+ New</Text>
                </TouchableOpacity>
              </View>
            </View>

            {chShowCalendar && (
              <HistoryCalendar
                activeDates={chActiveDates} accentColor={Colors.challenge}
                onSelectDate={setChSelectedDate} selectedDate={chSelectedDate} today={today}
              />
            )}
            {chIsViewingPast && (
              <View style={[styles.pastBanner, { borderColor: Colors.challenge + '40', backgroundColor: Colors.challenge + '10' }]}>
                <Text style={[styles.pastBannerText, { color: Colors.challenge }]}>
                  📅 {new Date(chSelectedDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </Text>
                <TouchableOpacity onPress={() => setChSelectedDate(today)}>
                  <Text style={[styles.pastBannerBack, { color: Colors.challenge }]}>Back</Text>
                </TouchableOpacity>
              </View>
            )}

            {challenges.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyEmoji}>🎯</Text>
                <Text style={styles.emptyTitle}>Start a challenge</Text>
                <Text style={styles.emptyDesc}>Set recurring reminders — drink water, stretch, breathe. Track every check-in.</Text>
                <TouchableOpacity
                  style={[styles.emptyBtn, { backgroundColor: Colors.challenge }]}
                  onPress={() => { setEditingChallenge(null); setShowAddChallenge(true); }}
                >
                  <Text style={styles.emptyBtnText}>Create my first challenge</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {chTotalSlots > 0 && (
                  <View style={styles.overallProgress}>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${(chTotalDone / chTotalSlots) * 100}%` as any, backgroundColor: Colors.challenge }]} />
                    </View>
                    <Text style={[styles.progressLabel, { color: Colors.challenge }]}>
                      {Math.round((chTotalDone / chTotalSlots) * 100)}%
                    </Text>
                  </View>
                )}
                {chActive.map(c => (
                  <ChallengeCard
                    key={c.id} challenge={c}
                    logs={chLogsForDate.filter(l => l.challengeId === c.id)}
                    onToggleSlot={(slot, completed) => handleToggleSlot(c, slot, completed)}
                    onEdit={() => { setEditingChallenge(c); setShowAddChallenge(true); }}
                  />
                ))}
                {chInactive.length > 0 && (
                  <>
                    <Text style={[styles.sectionLabel, { marginTop: 12 }]}>Paused</Text>
                    {chInactive.map(c => (
                      <ChallengeCard
                        key={c.id} challenge={c}
                        logs={chLogsForDate.filter(l => l.challengeId === c.id)}
                        onToggleSlot={(slot, completed) => handleToggleSlot(c, slot, completed)}
                        onEdit={() => { setEditingChallenge(c); setShowAddChallenge(true); }}
                      />
                    ))}
                  </>
                )}
              </>
            )}
          </>
        )}

        {/* ══════════ EXERCISE ══════════ */}
        {activeTab === 'exercise' && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {exTotalToday > 0 ? `${exTotalToday} sets done today` : 'No sets done yet'}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  style={[styles.iconBtn, exShowCalendar && { borderColor: Colors.exercise, backgroundColor: Colors.exercise + '15' }]}
                  onPress={() => { setExShowCalendar(v => !v); if (exShowCalendar) setExSelectedDate(today); }}
                >
                  <Text style={styles.iconBtnText}>📅</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.iconBtn, exSettings.enabled && { borderColor: Colors.exercise, backgroundColor: Colors.exercise + '15' }]}
                  onPress={() => setShowExSettings(true)}
                >
                  <Text style={styles.iconBtnText}>⚙️</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.addBtn, { backgroundColor: Colors.exercise + '20', borderColor: Colors.exercise }]}
                  onPress={() => setShowAddExercise(true)}
                >
                  <Text style={[styles.addBtnText, { color: Colors.exercise }]}>+ Add</Text>
                </TouchableOpacity>
              </View>
            </View>

            {exShowCalendar && (
              <HistoryCalendar
                activeDates={exActiveDates} accentColor={Colors.exercise}
                onSelectDate={setExSelectedDate} selectedDate={exSelectedDate} today={today}
              />
            )}
            {exIsViewingPast && (
              <View style={[styles.pastBanner, { borderColor: Colors.exercise + '40', backgroundColor: Colors.exercise + '10' }]}>
                <Text style={[styles.pastBannerText, { color: Colors.exercise }]}>
                  📅 {new Date(exSelectedDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </Text>
                <TouchableOpacity onPress={() => setExSelectedDate(today)}>
                  <Text style={[styles.pastBannerBack, { color: Colors.exercise }]}>Back</Text>
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity
              style={[styles.reminderPill, exSettings.enabled
                ? { backgroundColor: Colors.exercise + '10', borderColor: Colors.exercise + '40' }
                : { backgroundColor: Colors.surface2, borderColor: Colors.border }
              ]}
              onPress={() => setShowExSettings(true)}
            >
              <Text style={[styles.reminderText, exSettings.enabled && { color: Colors.exercise }]}>
                {exSettings.enabled
                  ? `💪 Reminders on — every ${exSettings.intervalMinutes < 60 ? `${exSettings.intervalMinutes}m` : `${exSettings.intervalMinutes / 60}h`} (${formatHour(exSettings.startHour)}–${formatHour(exSettings.endHour)})`
                  : '🔕 Reminders off — tap to configure'}
              </Text>
            </TouchableOpacity>

            {exercises.filter(e => !e.isCustom).map(ex => (
              <ExerciseCard
                key={ex.id} exercise={ex}
                log={exLogsForDate.find(l => l.exerciseId === ex.id)}
                onMarkDone={() => handleMarkDone(ex)}
              />
            ))}
            {exercises.filter(e => e.isCustom).map(ex => (
              <ExerciseCard
                key={ex.id} exercise={ex}
                log={exLogsForDate.find(l => l.exerciseId === ex.id)}
                onMarkDone={() => handleMarkDone(ex)}
                onEdit={() => { setEditingExercise(ex); setShowAddExercise(true); }}
              />
            ))}
          </>
        )}

        {/* ══════════ MEDICINE ══════════ */}
        {activeTab === 'medicine' && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {medicines.length > 0 ? `${medTaken}/${medicines.length} taken today` : "Today's Medicines"}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  style={[styles.iconBtn, medShowCalendar && { borderColor: Colors.medicine, backgroundColor: Colors.medicine + '15' }]}
                  onPress={() => { setMedShowCalendar(v => !v); if (medShowCalendar) setMedSelectedDate(today); }}
                >
                  <Text style={styles.iconBtnText}>📅</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.addBtn, { backgroundColor: Colors.medicine + '20', borderColor: Colors.medicine }]}
                  onPress={() => setShowAddMedicine(true)}
                >
                  <Text style={[styles.addBtnText, { color: Colors.medicine }]}>+ Add</Text>
                </TouchableOpacity>
              </View>
            </View>

            {medShowCalendar && (
              <HistoryCalendar
                activeDates={medActiveDates} accentColor={Colors.medicine}
                onSelectDate={setMedSelectedDate} selectedDate={medSelectedDate} today={today}
              />
            )}
            {medIsViewingPast && (
              <View style={[styles.pastBanner, { borderColor: Colors.medicine + '40', backgroundColor: Colors.medicine + '10' }]}>
                <Text style={[styles.pastBannerText, { color: Colors.medicine }]}>
                  📅 {new Date(medSelectedDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </Text>
                <TouchableOpacity onPress={() => setMedSelectedDate(today)}>
                  <Text style={[styles.pastBannerBack, { color: Colors.medicine }]}>Back</Text>
                </TouchableOpacity>
              </View>
            )}

            {medicines.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyEmoji}>💊</Text>
                <Text style={styles.emptyTitle}>No medicines yet</Text>
                <Text style={styles.emptyDesc}>Tap "+ Add" to add your first medicine and set reminders.</Text>
              </View>
            ) : (
              TIME_SECTIONS.map(section => {
                const group = medicines.filter(m => getMedSection(m) === section.key);
                if (group.length === 0) return null;
                const groupTaken = group.filter(m => medLogMap[m.id]?.taken).length;
                return (
                  <View key={section.key} style={styles.medSection}>
                    <View style={styles.medSectionHeader}>
                      <Text style={styles.medSectionEmoji}>{section.emoji}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.medSectionLabel}>{section.key}</Text>
                        <Text style={styles.medSectionRange}>{section.range}</Text>
                      </View>
                      <Text style={[styles.medSectionCount, { color: Colors.medicine }]}>{groupTaken}/{group.length}</Text>
                    </View>
                    {group.map(medicine => (
                      <MedicineCard
                        key={medicine.id} medicine={medicine}
                        log={medLogMap[medicine.id]}
                        onToggle={() => handleToggleTaken(medicine)}
                        onEdit={() => setEditingMedicine(medicine)}
                        onDelete={() => handleDeleteMedicine(medicine)}
                      />
                    ))}
                  </View>
                );
              })
            )}
          </>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Challenges modal */}
      <AddChallengeModal
        visible={showAddChallenge} editing={editingChallenge}
        onSave={handleSaveChallenge} onDelete={handleDeleteChallenge}
        onClose={() => { setShowAddChallenge(false); setEditingChallenge(null); }}
      />

      {/* Exercise modals */}
      <AddExerciseModal
        visible={showAddExercise} editing={editingExercise}
        onSave={handleSaveExercise} onDelete={handleDeleteExercise}
        onClose={() => { setShowAddExercise(false); setEditingExercise(null); }}
      />
      <ExerciseSettingsModal
        visible={showExSettings} settings={exSettings}
        onSave={handleSaveExSettings} onClose={() => setShowExSettings(false)}
      />

      {/* Medicine modals */}
      <AddMedicineModal visible={showAddMedicine} onSave={handleAddMedicine} onClose={() => setShowAddMedicine(false)} />
      {editingMedicine && (
        <AddMedicineModal
          visible={true} existing={editingMedicine}
          onSave={handleEditMedicine} onClose={() => setEditingMedicine(null)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  header: { marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '800', color: Colors.text },

  subTabBar: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  subTab: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, borderRadius: 14,
    borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.surface2,
  },
  subTabEmoji: { fontSize: 15 },
  subTabText: { fontSize: 13, color: Colors.textMuted, fontWeight: '500' },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: Colors.textMuted, flex: 1 },
  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12,
  },

  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surface2, borderWidth: 1, borderColor: Colors.border,
  },
  iconBtnText: { fontSize: 18 },
  addBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, borderWidth: 1.5 },
  addBtnText: { fontSize: 13, fontWeight: '700' },

  pastBanner: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 16,
  },
  pastBannerText: { fontSize: 13, fontWeight: '600', flex: 1 },
  pastBannerBack: { fontSize: 13, fontWeight: '700' },

  overallProgress: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  progressTrack: { flex: 1, height: 6, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  progressLabel: { fontSize: 13, fontWeight: '700', minWidth: 36 },

  reminderPill: { padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 16 },
  reminderText: { fontSize: 13, color: Colors.textMuted, fontWeight: '500' },

  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, marginBottom: 8 },
  emptyDesc: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', lineHeight: 21, marginBottom: 24 },
  emptyBtn: { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 16 },
  emptyBtnText: { fontSize: 15, fontWeight: '700', color: Colors.white },

  // Medicine sections
  medSection: { marginBottom: 8 },
  medSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  medSectionEmoji: { fontSize: 18 },
  medSectionLabel: { fontSize: 13, fontWeight: '700', color: Colors.text },
  medSectionRange: { fontSize: 11, color: Colors.textDisabled },
  medSectionCount: { fontSize: 13, fontWeight: '700' },
});
