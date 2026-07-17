import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  ScrollView, Alert, Vibration, TextInput, Modal,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Colors } from '../../constants/Colors';
import { TimerCircle } from '../../components/focus/TimerCircle';
import { HistoryCalendar } from '../../components/shared/HistoryCalendar';
import { focusDb as focusStorage } from '../../utils/db';
import { sendPomodoroCompleteNotification, requestNotificationPermissions } from '../../utils/notifications';
import { getToday, formatDuration } from '../../utils/dateUtils';
import { FocusSession } from '../../types';

const DEFAULT_MINUTES = 25;
type Phase = 'focus' | 'break';

export default function FocusScreen() {
  const today = getToday();

  const [totalSeconds, setTotalSeconds] = useState(DEFAULT_MINUTES * 60);
  const [timeLeft, setTimeLeft] = useState(DEFAULT_MINUTES * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [allSessions, setAllSessions] = useState<FocusSession[]>([]);
  const [showCustom, setShowCustom] = useState(false);
  const [customMinutes, setCustomMinutes] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedDate, setSelectedDate] = useState(today);
  const [showAddPast, setShowAddPast] = useState(false);
  const [pastMinutes, setPastMinutes] = useState('25');
  const [completionVisible, setCompletionVisible] = useState(false);
  const [completionDuration, setCompletionDuration] = useState(0);
  const [breakDoneVisible, setBreakDoneVisible] = useState(false);
  const [phase, setPhase] = useState<Phase>('focus');

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const phaseRef = useRef<Phase>('focus');
  // remembers user's chosen focus duration across break transitions
  const focusDurationRef = useRef(DEFAULT_MINUTES * 60);

  const isViewingPast = selectedDate !== today;
  const sessions = allSessions.filter(s => s.date === selectedDate && s.completed);
  const activeDates = new Set(allSessions.filter(s => s.completed).map(s => s.date));
  const completedToday = allSessions.filter(s => s.date === today && s.completed).length;
  const todayTotal = allSessions.filter(s => s.date === today && s.completed).reduce((sum, s) => sum + s.duration, 0);
  const selectedTotal = sessions.reduce((sum, s) => sum + s.duration, 0);

  // Session block dots (cycles every 4)
  const filledDots = completedToday % 4 === 0 && completedToday > 0 ? 4 : completedToday % 4;
  const isLongBreak = completedToday > 0 && completedToday % 4 === 0;
  const isBreak = phase === 'break';
  const timerColor = isBreak ? Colors.medicine : Colors.focus;

  const loadSessions = useCallback(async () => {
    const all = await focusStorage.getAll();
    setAllSessions(all);
  }, []);

  useFocusEffect(useCallback(() => {
    loadSessions();
    requestNotificationPermissions();
  }, [loadSessions]));

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) { handleComplete(); return 0; }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning]);

  const handleComplete = useCallback(async () => {
    setIsRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);

    if (phaseRef.current === 'focus') {
      Vibration.vibrate([0, 400, 200, 400, 200, 800]);
      await sendPomodoroCompleteNotification();
      const session: FocusSession = {
        id: sessionIdRef.current ?? Date.now().toString(),
        date: today, duration: totalSeconds, targetDuration: totalSeconds,
        completed: true, timestamp: Date.now(),
      };
      await focusStorage.save(session);
      sessionIdRef.current = null;
      const updated = await focusStorage.getAll();
      setAllSessions(updated);
      const todayCount = updated.filter(s => s.date === today && s.completed).length;
      setCompletionDuration(totalSeconds);
      setCompletionVisible(true);
      setTimeout(() => setCompletionVisible(false), 4000);

      // Auto-start break (15 min after every 4th session, else 5 min)
      const breakDur = todayCount % 4 === 0 ? 15 * 60 : 5 * 60;
      phaseRef.current = 'break';
      setPhase('break');
      setTotalSeconds(breakDur);
      setTimeLeft(breakDur);
      setTimeout(() => setIsRunning(true), 1200);
    } else {
      // Break finished
      Vibration.vibrate([0, 300, 100, 300]);
      phaseRef.current = 'focus';
      setPhase('focus');
      const focusDur = focusDurationRef.current;
      setTotalSeconds(focusDur);
      setTimeLeft(focusDur);
      setBreakDoneVisible(true);
      setTimeout(() => setBreakDoneVisible(false), 4000);
    }
  }, [totalSeconds, today]);

  const handleStart = () => {
    if (!isRunning && timeLeft === 0) setTimeLeft(totalSeconds);
    if (phaseRef.current === 'focus' && !sessionIdRef.current) {
      sessionIdRef.current = Date.now().toString();
    }
    setIsRunning(true);
  };

  const handlePause = () => setIsRunning(false);

  const handleReset = () => {
    setIsRunning(false);
    if (phaseRef.current === 'break') {
      phaseRef.current = 'focus';
      setPhase('focus');
      setTotalSeconds(focusDurationRef.current);
      setTimeLeft(focusDurationRef.current);
    } else {
      setTimeLeft(totalSeconds);
    }
    sessionIdRef.current = null;
  };

  const handleSkipBreak = () => {
    setIsRunning(false);
    phaseRef.current = 'focus';
    setPhase('focus');
    setTotalSeconds(focusDurationRef.current);
    setTimeLeft(focusDurationRef.current);
  };

  const handleSetDuration = (minutes: number) => {
    const secs = minutes * 60;
    focusDurationRef.current = secs;
    setTotalSeconds(secs); setTimeLeft(secs);
    setIsRunning(false); sessionIdRef.current = null;
  };

  const handleCustomSave = () => {
    const mins = parseInt(customMinutes, 10);
    if (!mins || mins < 1 || mins > 120) {
      Alert.alert('Invalid', 'Enter a duration between 1 and 120 minutes.'); return;
    }
    handleSetDuration(mins); setShowCustom(false); setCustomMinutes('');
  };

  const handleAddPastSession = async () => {
    const mins = parseInt(pastMinutes, 10);
    if (!mins || mins < 1 || mins > 480) {
      Alert.alert('Invalid', 'Enter 1–480 minutes.'); return;
    }
    const session: FocusSession = {
      id: Date.now().toString(), date: selectedDate,
      duration: mins * 60, targetDuration: mins * 60,
      completed: true, timestamp: Date.now(),
    };
    await focusStorage.save(session);
    await loadSessions();
    setShowAddPast(false);
    setPastMinutes('25');
  };

  const progress = totalSeconds > 0 ? (totalSeconds - timeLeft) / totalSeconds : 0;

  const DURATIONS = [15, 25, 45, 60];
  const dateLabel = isViewingPast
    ? new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Today';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} bounces={false}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Focus</Text>
            <Text style={styles.subtitle}>Pomodoro Timer</Text>
          </View>
          <TouchableOpacity
            style={[styles.calBtn, showCalendar && { borderColor: Colors.focus, backgroundColor: Colors.focus + '15' }]}
            onPress={() => { setShowCalendar(v => !v); if (showCalendar) setSelectedDate(today); }}
          >
            <Text style={{ fontSize: 18 }}>📅</Text>
          </TouchableOpacity>
        </View>

        {showCalendar && (
          <View style={{ width: '100%', marginBottom: 12 }}>
            <HistoryCalendar
              activeDates={activeDates}
              accentColor={Colors.focus}
              onSelectDate={setSelectedDate}
              selectedDate={selectedDate}
              today={today}
            />
          </View>
        )}

        {isViewingPast ? (
          <View style={{ width: '100%' }}>
            <View style={styles.pastBanner}>
              <Text style={styles.pastBannerText}>📅 {dateLabel}</Text>
              <TouchableOpacity onPress={() => setSelectedDate(today)}>
                <Text style={[styles.pastBannerBack, { color: Colors.focus }]}>Back to today</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.pastStats}>
              <View style={styles.pastStatCard}>
                <Text style={[styles.pastStatVal, { color: Colors.focus }]}>{sessions.length}</Text>
                <Text style={styles.pastStatLabel}>Sessions</Text>
              </View>
              <View style={styles.pastStatCard}>
                <Text style={[styles.pastStatVal, { color: Colors.focus }]}>{formatDuration(selectedTotal)}</Text>
                <Text style={styles.pastStatLabel}>Focus time</Text>
              </View>
            </View>
            {sessions.length > 0 ? (
              <View style={styles.sessionList}>
                {sessions.map((s, i) => (
                  <View key={s.id} style={styles.sessionRow}>
                    <Text style={styles.sessionNum}>#{i + 1}</Text>
                    <Text style={styles.sessionDur}>{formatDuration(s.duration)}</Text>
                    <Text style={styles.sessionTime}>
                      {new Date(s.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.pastEmpty}>
                <Text style={styles.pastEmptyText}>No sessions logged for this day</Text>
              </View>
            )}
            <TouchableOpacity style={styles.addPastBtn} onPress={() => setShowAddPast(true)}>
              <Text style={styles.addPastBtnText}>+ Log past session</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Session progress dots */}
            <View style={styles.dotsRow}>
              {[0, 1, 2, 3].map(i => (
                <View
                  key={i}
                  style={[styles.dot, i < filledDots ? { backgroundColor: Colors.focus } : { backgroundColor: Colors.border }]}
                />
              ))}
              <Text style={styles.dotsLabel}>
                {isBreak
                  ? (isLongBreak ? '🎉 Long break!' : '☕ Short break')
                  : completedToday === 0
                    ? 'Start your first session'
                    : `${filledDots}/4 in this block`}
              </Text>
            </View>

            {/* Break phase banner */}
            {isBreak && (
              <View style={[styles.phaseBanner, { backgroundColor: Colors.medicine + '15', borderColor: Colors.medicine + '40' }]}>
                <Text style={[styles.phaseBannerText, { color: Colors.medicine }]}>
                  {isLongBreak ? '🌟 15-min Long Break' : '☕ 5-min Break'}
                </Text>
                <Text style={styles.phaseBannerSub}>Relax — next session starts after</Text>
              </View>
            )}

            <View style={styles.timerContainer}>
              <TimerCircle progress={progress} timeLeft={timeLeft} color={timerColor} isRunning={isRunning} />
            </View>

            <View style={styles.controls}>
              {isBreak ? (
                <>
                  {!isRunning ? (
                    <TouchableOpacity style={[styles.startBtn, { backgroundColor: Colors.medicine }]} onPress={handleStart}>
                      <Text style={styles.startBtnText}>▶  Resume Break</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity style={[styles.pauseBtn, { borderColor: Colors.medicine }]} onPress={handlePause}>
                      <Text style={[styles.pauseBtnText, { color: Colors.medicine }]}>⏸  Pause</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity style={styles.skipBtn} onPress={handleSkipBreak}>
                    <Text style={styles.skipBtnText}>Skip →</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  {!isRunning ? (
                    <TouchableOpacity style={styles.startBtn} onPress={handleStart}>
                      <Text style={styles.startBtnText}>
                        {timeLeft === totalSeconds ? '▶  Start' : '▶  Resume'}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity style={styles.pauseBtn} onPress={handlePause}>
                      <Text style={styles.pauseBtnText}>⏸  Pause</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
                    <Text style={styles.resetBtnText}>↺</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            {/* Duration picker — only during focus phase */}
            {!isBreak && (
              <View style={styles.durationSection}>
                <Text style={styles.durationLabel}>Duration</Text>
                <View style={styles.durationRow}>
                  {DURATIONS.map(min => (
                    <TouchableOpacity
                      key={min}
                      style={[styles.durationBtn, totalSeconds === min * 60 && !isRunning && styles.durationBtnActive]}
                      onPress={() => !isRunning && handleSetDuration(min)}
                      disabled={isRunning}
                    >
                      <Text style={[styles.durationBtnText, totalSeconds === min * 60 && !isRunning && styles.durationBtnTextActive]}>
                        {min}m
                      </Text>
                    </TouchableOpacity>
                  ))}
                  <TouchableOpacity
                    style={styles.durationBtn} onPress={() => !isRunning && setShowCustom(true)} disabled={isRunning}
                  >
                    <Text style={styles.durationBtnText}>Custom</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{completedToday}</Text>
                <Text style={styles.statLabel}>Sessions</Text>
              </View>
              <View style={[styles.statCard, styles.statCardMiddle]}>
                <Text style={styles.statValue}>{formatDuration(todayTotal)}</Text>
                <Text style={styles.statLabel}>Total Focus</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{Math.round(focusDurationRef.current / 60)}m</Text>
                <Text style={styles.statLabel}>Session Length</Text>
              </View>
            </View>

            {/* Inline completion card */}
            {completionVisible && (
              <View style={styles.completionCard}>
                <Text style={styles.completionEmoji}>🍅</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.completionTitle}>Session complete!</Text>
                  <Text style={styles.completionSub}>
                    {formatDuration(completionDuration)} focused · {completedToday} session{completedToday !== 1 ? 's' : ''} today
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setCompletionVisible(false)}>
                  <Text style={styles.completionDismiss}>✕</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Break done card */}
            {breakDoneVisible && (
              <View style={[styles.completionCard, { backgroundColor: Colors.medicine + '14', borderColor: Colors.medicine + '40' }]}>
                <Text style={styles.completionEmoji}>✅</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.completionTitle}>Break's over!</Text>
                  <Text style={styles.completionSub}>Ready for your next session?</Text>
                </View>
                <TouchableOpacity onPress={() => setBreakDoneVisible(false)}>
                  <Text style={styles.completionDismiss}>✕</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.tipsCard}>
              <Text style={styles.tipsTitle}>How Pomodoro Works</Text>
              <Text style={styles.tipsText}>
                1. Set a timer and focus without interruptions{'\n'}
                2. When the bell rings, take a short break{'\n'}
                3. After 4 sessions, take a longer 15-min break{'\n'}
                4. Repeat to maintain deep focus all day
              </Text>
            </View>
          </>
        )}
      </ScrollView>

      {/* Custom duration modal */}
      <Modal visible={showCustom} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.overlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Custom Duration</Text>
            <TextInput
              style={styles.modalInput} value={customMinutes} onChangeText={setCustomMinutes}
              placeholder="Minutes (1-120)" placeholderTextColor={Colors.textDisabled}
              keyboardType="number-pad" autoFocus
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => { setShowCustom(false); setCustomMinutes(''); }}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalSave, { backgroundColor: Colors.focus }]} onPress={handleCustomSave}>
                <Text style={styles.modalSaveText}>Set</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Log past session modal */}
      <Modal visible={showAddPast} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.overlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Log Past Session</Text>
            <Text style={styles.modalSub}>{dateLabel}</Text>
            <TextInput
              style={styles.modalInput} value={pastMinutes} onChangeText={setPastMinutes}
              placeholder="Duration in minutes" placeholderTextColor={Colors.textDisabled}
              keyboardType="number-pad" autoFocus
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => { setShowAddPast(false); setPastMinutes('25'); }}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalSave, { backgroundColor: Colors.focus }]} onPress={handleAddPastSession}>
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: 40, alignItems: 'center' },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', width: '100%', marginBottom: 8 },
  title: { fontSize: 28, fontWeight: '800', color: Colors.text, marginBottom: 2 },
  subtitle: { fontSize: 15, color: Colors.textMuted },
  calBtn: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, marginTop: 4,
  },

  // Session progress dots
  dotsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12, width: '100%' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  dotsLabel: { fontSize: 12, color: Colors.textMuted, fontWeight: '500', flex: 1 },

  // Break phase banner
  phaseBanner: {
    width: '100%', padding: 14, borderRadius: 14, borderWidth: 1,
    marginBottom: 8, alignItems: 'center',
  },
  phaseBannerText: { fontSize: 15, fontWeight: '800', marginBottom: 3 },
  phaseBannerSub: { fontSize: 12, color: Colors.textMuted },

  // Past date
  pastBanner: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 12, borderRadius: 12, borderWidth: 1,
    borderColor: Colors.focus + '40', backgroundColor: Colors.focus + '10',
    marginBottom: 16, width: '100%',
  },
  pastBannerText: { fontSize: 13, fontWeight: '600', color: Colors.focus },
  pastBannerBack: { fontSize: 13, fontWeight: '700' },
  pastStats: { flexDirection: 'row', gap: 12, marginBottom: 20, width: '100%' },
  pastStatCard: {
    flex: 1, backgroundColor: Colors.surface, borderRadius: 16,
    padding: 16, alignItems: 'center', borderWidth: 1, borderColor: Colors.border,
  },
  pastStatVal: { fontSize: 24, fontWeight: '800', marginBottom: 4 },
  pastStatLabel: { fontSize: 11, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  sessionList: {
    backgroundColor: Colors.surface, borderRadius: 16, borderWidth: 1,
    borderColor: Colors.border, marginBottom: 16, width: '100%', overflow: 'hidden',
  },
  sessionRow: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 12,
  },
  sessionNum: { fontSize: 12, color: Colors.textDisabled, fontWeight: '700', width: 24 },
  sessionDur: { flex: 1, fontSize: 14, fontWeight: '700', color: Colors.focus },
  sessionTime: { fontSize: 12, color: Colors.textMuted },
  pastEmpty: {
    padding: 24, alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: 16, borderWidth: 1, borderColor: Colors.border, marginBottom: 16, width: '100%',
  },
  pastEmptyText: { fontSize: 13, color: Colors.textDisabled },
  addPastBtn: {
    backgroundColor: Colors.focus + '20', borderWidth: 1.5, borderColor: Colors.focus,
    borderRadius: 16, paddingVertical: 14, alignItems: 'center', width: '100%',
  },
  addPastBtnText: { fontSize: 15, fontWeight: '700', color: Colors.focus },

  // Timer
  timerContainer: { marginVertical: 16 },
  controls: { flexDirection: 'row', gap: 12, marginBottom: 24, width: '100%' },
  startBtn: { flex: 1, backgroundColor: Colors.focus, borderRadius: 16, height: 54, alignItems: 'center', justifyContent: 'center' },
  startBtnText: { fontSize: 17, fontWeight: '700', color: Colors.white },
  pauseBtn: {
    flex: 1, backgroundColor: Colors.surfaceElevated, borderRadius: 16,
    height: 54, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: Colors.focus,
  },
  pauseBtnText: { fontSize: 17, fontWeight: '700', color: Colors.focus },
  resetBtn: {
    width: 54, height: 54, borderRadius: 16, backgroundColor: Colors.surfaceElevated,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border,
  },
  resetBtnText: { fontSize: 20, color: Colors.textMuted },
  skipBtn: {
    paddingHorizontal: 20, height: 54, borderRadius: 16, backgroundColor: Colors.surfaceElevated,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border,
  },
  skipBtnText: { fontSize: 15, fontWeight: '700', color: Colors.textMuted },
  durationSection: { width: '100%', marginBottom: 24 },
  durationLabel: { fontSize: 13, fontWeight: '700', color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 },
  durationRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  durationBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, backgroundColor: Colors.surfaceElevated, borderWidth: 1, borderColor: Colors.border },
  durationBtnActive: { backgroundColor: Colors.focus + '20', borderColor: Colors.focus },
  durationBtnText: { fontSize: 14, color: Colors.textMuted, fontWeight: '500' },
  durationBtnTextActive: { color: Colors.focus, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 12, width: '100%', marginBottom: 20 },
  statCard: { flex: 1, backgroundColor: Colors.surface2, borderRadius: 16, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  statCardMiddle: { borderColor: Colors.focus + '50' },
  statValue: { fontSize: 20, fontWeight: '800', color: Colors.text, marginBottom: 4 },
  statLabel: { fontSize: 10, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  completionCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.focus + '14', borderRadius: 16,
    padding: 16, marginBottom: 16, borderWidth: 1, borderColor: Colors.focus + '40', width: '100%',
  },
  completionEmoji: { fontSize: 28 },
  completionTitle: { fontSize: 15, fontWeight: '800', color: Colors.text, marginBottom: 2 },
  completionSub: { fontSize: 12, color: Colors.textMuted },
  completionDismiss: { fontSize: 14, color: Colors.textDisabled, padding: 4 },
  tipsCard: { width: '100%', backgroundColor: Colors.surface2, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: Colors.border },
  tipsTitle: { fontSize: 14, fontWeight: '700', color: Colors.text, marginBottom: 10 },
  tipsText: { fontSize: 13, color: Colors.textMuted, lineHeight: 22 },

  // Modals
  overlay: { flex: 1, backgroundColor: Colors.overlay, alignItems: 'center', justifyContent: 'center' },
  modalBox: { backgroundColor: Colors.surface, borderRadius: 20, padding: 24, width: '80%', borderWidth: 1, borderColor: Colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, marginBottom: 4, textAlign: 'center' },
  modalSub: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', marginBottom: 16 },
  modalInput: {
    backgroundColor: Colors.surfaceElevated, borderRadius: 12, padding: 14,
    fontSize: 20, color: Colors.text, textAlign: 'center', marginBottom: 20,
    borderWidth: 1, borderColor: Colors.border,
  },
  modalBtns: { flexDirection: 'row', gap: 12 },
  modalCancel: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: Colors.surfaceElevated, alignItems: 'center' },
  modalCancelText: { color: Colors.textMuted, fontWeight: '600', fontSize: 15 },
  modalSave: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center' },
  modalSaveText: { color: Colors.white, fontWeight: '700', fontSize: 15 },
});
