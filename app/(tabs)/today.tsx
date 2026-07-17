import React, { useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView,
  TouchableOpacity, RefreshControl,
} from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../context/AuthContext';
import { PRACTICES } from '../../constants/practices';
import {
  practiceDb, focusDb, medicineDb, medicineLogDb,
  exerciseDb, exerciseLogDb, challengeDb, challengeLogDb,
} from '../../utils/db';
import { getSlotsForChallenge } from '../../utils/notifications';
import { getToday, getTodayLabel, formatDuration } from '../../utils/dateUtils';
import { useState } from 'react';
import { Alert } from 'react-native';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export default function TodayScreen() {
  const today = getToday();
  const { signOut } = useAuth();

  const [practiceScores, setPracticeScores] = useState<Record<string, number>>({});
  const [focusSessions, setFocusSessions] = useState<number>(0);
  const [focusMinutes, setFocusMinutes] = useState<number>(0);
  const [medicineTaken, setMedicineTaken] = useState(0);
  const [medicineTotal, setMedicineTotal] = useState(0);
  const [exerciseSets, setExerciseSets] = useState(0);
  const [challengeDone, setChallengeDone] = useState(0);
  const [challengeTotal, setChallengeTotal] = useState(0);
  const [streak, setStreak] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [allPracticeIds, setAllPracticeIds] = useState<string[]>(PRACTICES.map(p => p.id));

  const loadData = useCallback(async () => {
    const [
      scores, sessions, meds, medLogs, exLogs, challenges, chLogs,
    ] = await Promise.all([
      practiceDb.getAll(),
      focusDb.getAll(),
      medicineDb.getAll(),
      medicineLogDb.getAll(),
      exerciseLogDb.getAll(),
      challengeDb.getAll(),
      challengeLogDb.getAll(),
    ]);

    // Practice
    const todayScores = scores.filter(s => s.date === today);
    const scoreMap: Record<string, number> = {};
    todayScores.forEach(s => { scoreMap[s.topic] = s.score; });
    setPracticeScores(scoreMap);

    // Streak (count consecutive fully-scored days)
    const practiceIds = PRACTICES.map(p => p.id);
    setAllPracticeIds(practiceIds);
    let st = 0;
    const d = new Date(today + 'T00:00:00');
    for (let i = 0; i < 365; i++) {
      const key = d.toISOString().split('T')[0];
      const dayScored = new Set(scores.filter(s => s.date === key).map(s => s.topic));
      if (!practiceIds.every(id => dayScored.has(id))) break;
      st++;
      d.setDate(d.getDate() - 1);
    }
    setStreak(st);

    // Focus
    const todaySessions = sessions.filter(s => s.date === today && s.completed);
    setFocusSessions(todaySessions.length);
    setFocusMinutes(Math.round(todaySessions.reduce((sum, s) => sum + s.duration, 0) / 60));

    // Medicine
    const todayMedLogs = medLogs.filter(l => l.date === today);
    setMedicineTotal(meds.length);
    setMedicineTaken(todayMedLogs.filter(l => l.taken).length);

    // Exercise
    const todayExLogs = exLogs.filter(l => l.date === today);
    setExerciseSets(todayExLogs.reduce((sum, l) => sum + l.count, 0));

    // Challenges
    const activeChLogs = chLogs.filter(l => l.date === today);
    let totalSlots = 0;
    let doneSlots = 0;
    challenges.forEach(ch => {
      const slots = getSlotsForChallenge(ch);
      totalSlots += slots.length;
      doneSlots += activeChLogs.filter(l => l.challengeId === ch.id && l.completed).length;
    });
    setChallengeTotal(totalSlots);
    setChallengeDone(doneSlots);
  }, [today]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const scoredCount = allPracticeIds.filter(id => practiceScores[id] !== undefined).length;
  const totalPractices = allPracticeIds.length;

  const allDone =
    scoredCount === totalPractices && totalPractices > 0 &&
    medicineTaken === medicineTotal && medicineTotal > 0 &&
    focusSessions > 0;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>{getGreeting()} 👋</Text>
            <Text style={styles.dateLabel}>{getTodayLabel()}</Text>
          </View>
          <TouchableOpacity
            style={styles.avatarBtn}
            onPress={() => Alert.alert('Sign out', 'Sign out of Habify?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Sign out', style: 'destructive', onPress: signOut },
            ])}
          >
            <Text style={styles.avatarText}>👤</Text>
          </TouchableOpacity>
        </View>

        {/* Streak banner */}
        {streak > 0 ? (
          <View style={styles.streakBanner}>
            <Text style={styles.streakFire}>🔥</Text>
            <View>
              <Text style={styles.streakNum}>{streak} day streak</Text>
              <Text style={styles.streakSub}>Keep it going!</Text>
            </View>
            {allDone && <Text style={styles.streakBadge}>✨ All done!</Text>}
          </View>
        ) : (
          <View style={[styles.streakBanner, { borderColor: Colors.primary + '30' }]}>
            <Text style={{ fontSize: 20 }}>🌱</Text>
            <Text style={styles.streakSub}>Start today to build your streak</Text>
          </View>
        )}

        <Text style={styles.sectionLabel}>Today's Habits</Text>

        {/* Practice card */}
        <TouchableOpacity
          style={[styles.habitCard, { borderLeftColor: Colors.primary }]}
          onPress={() => router.navigate('/(tabs)/index' as any)}
          activeOpacity={0.8}
        >
          <View style={styles.habitHeader}>
            <View style={[styles.habitIcon, { backgroundColor: Colors.primary + '20' }]}>
              <Text style={styles.habitEmoji}>🧘</Text>
            </View>
            <View style={styles.habitInfo}>
              <Text style={styles.habitName}>Practice</Text>
              <Text style={styles.habitSub}>{scoredCount}/{totalPractices} scored today</Text>
            </View>
            <Text style={[styles.habitCount, { color: Colors.primary }]}>
              {scoredCount === totalPractices && totalPractices > 0 ? '✓' : `${scoredCount}/${totalPractices}`}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[
              styles.progressFill,
              {
                width: totalPractices > 0 ? `${(scoredCount / totalPractices) * 100}%` as any : '0%',
                backgroundColor: Colors.primary,
              },
            ]} />
          </View>
          {scoredCount < totalPractices && (
            <Text style={[styles.habitCta, { color: Colors.primary }]}>Score practices →</Text>
          )}
        </TouchableOpacity>

        {/* Focus card */}
        <TouchableOpacity
          style={[styles.habitCard, { borderLeftColor: Colors.focus }]}
          onPress={() => router.navigate('/(tabs)/focus')}
          activeOpacity={0.8}
        >
          <View style={styles.habitHeader}>
            <View style={[styles.habitIcon, { backgroundColor: Colors.focus + '20' }]}>
              <Text style={styles.habitEmoji}>🍅</Text>
            </View>
            <View style={styles.habitInfo}>
              <Text style={styles.habitName}>Focus</Text>
              <Text style={styles.habitSub}>
                {focusSessions > 0
                  ? `${focusSessions} session${focusSessions > 1 ? 's' : ''} · ${focusMinutes} min`
                  : 'No sessions yet'}
              </Text>
            </View>
            <Text style={[styles.habitCount, { color: Colors.focus }]}>
              {focusSessions > 0 ? `${focusMinutes}m` : '—'}
            </Text>
          </View>
          {focusSessions === 0 && (
            <Text style={[styles.habitCta, { color: Colors.focus }]}>Start a session →</Text>
          )}
        </TouchableOpacity>

        {/* Medicine card */}
        <TouchableOpacity
          style={[styles.habitCard, { borderLeftColor: Colors.medicine }]}
          onPress={() => router.navigate('/(tabs)/habits' as any)}
          activeOpacity={0.8}
        >
          <View style={styles.habitHeader}>
            <View style={[styles.habitIcon, { backgroundColor: Colors.medicine + '20' }]}>
              <Text style={styles.habitEmoji}>💊</Text>
            </View>
            <View style={styles.habitInfo}>
              <Text style={styles.habitName}>Medicine</Text>
              <Text style={styles.habitSub}>
                {medicineTotal > 0 ? `${medicineTaken}/${medicineTotal} taken today` : 'No medicines added'}
              </Text>
            </View>
            <Text style={[styles.habitCount, { color: Colors.medicine }]}>
              {medicineTotal > 0 ? (medicineTaken === medicineTotal ? '✓' : `${medicineTaken}/${medicineTotal}`) : '—'}
            </Text>
          </View>
          {medicineTotal > 0 && (
            <View style={styles.progressTrack}>
              <View style={[
                styles.progressFill,
                {
                  width: `${(medicineTaken / medicineTotal) * 100}%` as any,
                  backgroundColor: Colors.medicine,
                },
              ]} />
            </View>
          )}
        </TouchableOpacity>

        {/* Exercise card */}
        <TouchableOpacity
          style={[styles.habitCard, { borderLeftColor: Colors.exercise }]}
          onPress={() => router.navigate('/(tabs)/habits' as any)}
          activeOpacity={0.8}
        >
          <View style={styles.habitHeader}>
            <View style={[styles.habitIcon, { backgroundColor: Colors.exercise + '20' }]}>
              <Text style={styles.habitEmoji}>💪</Text>
            </View>
            <View style={styles.habitInfo}>
              <Text style={styles.habitName}>Exercise</Text>
              <Text style={styles.habitSub}>
                {exerciseSets > 0 ? `${exerciseSets} sets today` : 'No sets logged yet'}
              </Text>
            </View>
            <Text style={[styles.habitCount, { color: Colors.exercise }]}>
              {exerciseSets > 0 ? `${exerciseSets}` : '—'}
            </Text>
          </View>
          {exerciseSets === 0 && (
            <Text style={[styles.habitCta, { color: Colors.exercise }]}>Log your first set →</Text>
          )}
        </TouchableOpacity>

        {/* Challenges card */}
        <TouchableOpacity
          style={[styles.habitCard, { borderLeftColor: Colors.challenge }]}
          onPress={() => router.navigate('/(tabs)/habits' as any)}
          activeOpacity={0.8}
        >
          <View style={styles.habitHeader}>
            <View style={[styles.habitIcon, { backgroundColor: Colors.challenge + '20' }]}>
              <Text style={styles.habitEmoji}>🎯</Text>
            </View>
            <View style={styles.habitInfo}>
              <Text style={styles.habitName}>Challenges</Text>
              <Text style={styles.habitSub}>
                {challengeTotal > 0
                  ? `${challengeDone}/${challengeTotal} slots done`
                  : 'No challenges active'}
              </Text>
            </View>
            <Text style={[styles.habitCount, { color: Colors.challenge }]}>
              {challengeTotal > 0 ? (challengeDone === challengeTotal ? '✓' : `${challengeDone}/${challengeTotal}`) : '—'}
            </Text>
          </View>
          {challengeTotal > 0 && (
            <View style={styles.progressTrack}>
              <View style={[
                styles.progressFill,
                {
                  width: `${(challengeDone / challengeTotal) * 100}%` as any,
                  backgroundColor: Colors.challenge,
                },
              ]} />
            </View>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },

  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 },
  greeting: { fontSize: 26, fontWeight: '800', color: Colors.text, marginBottom: 3 },
  dateLabel: { fontSize: 14, color: Colors.textMuted },
  avatarBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surface2, borderWidth: 1, borderColor: Colors.border,
    marginTop: 4,
  },
  avatarText: { fontSize: 18 },

  // Streak banner
  streakBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.surface2, borderRadius: 16, padding: 16, marginBottom: 24,
    borderWidth: 1, borderColor: Colors.analytics + '40',
  },
  streakFire: { fontSize: 28 },
  streakNum: { fontSize: 16, fontWeight: '800', color: Colors.analytics },
  streakSub: { fontSize: 12, color: Colors.textMuted },
  streakBadge: { marginLeft: 'auto', fontSize: 13, fontWeight: '700', color: Colors.primary },

  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 12,
  },

  // Habit cards
  habitCard: {
    backgroundColor: Colors.surface2, borderRadius: 18, padding: 16, marginBottom: 10,
    borderWidth: 1, borderColor: Colors.border, borderLeftWidth: 4,
  },
  habitHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  habitIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  habitEmoji: { fontSize: 20 },
  habitInfo: { flex: 1 },
  habitName: { fontSize: 15, fontWeight: '700', color: Colors.text, marginBottom: 2 },
  habitSub: { fontSize: 12, color: Colors.textMuted },
  habitCount: { fontSize: 16, fontWeight: '800' },
  habitCta: { fontSize: 12, fontWeight: '600', marginTop: 8 },

  progressTrack: {
    height: 4, backgroundColor: Colors.border, borderRadius: 2,
    overflow: 'hidden', marginTop: 10,
  },
  progressFill: { height: '100%', borderRadius: 2 },
});
