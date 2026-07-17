import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView,
  Dimensions, RefreshControl, TouchableOpacity,
} from 'react-native';
import { LineChart, BarChart } from 'react-native-gifted-charts';
import { useFocusEffect } from 'expo-router';
import { Colors } from '../../constants/Colors';
import { PRACTICES } from '../../constants/practices';
import {
  practiceDb as practiceStorage, focusDb as focusStorage,
  medicineDb as medicineStorage, medicineLogDb as medicineLogStorage,
  exerciseDb as exerciseStorage, exerciseLogDb as exerciseLogStorage,
} from '../../utils/db';
import { getLast7Days, formatDateShort, formatDuration } from '../../utils/dateUtils';
import { PracticeScore, FocusSession, Medicine, MedicineLog, Exercise, ExerciseLog } from '../../types';

const { width } = Dimensions.get('window');
const CHART_W = width - 48;

type TabKey = 'practice' | 'focus' | 'exercise' | 'medicine';
type DateRange = 7 | 30 | 90;

const TABS: { key: TabKey; label: string; color: string }[] = [
  { key: 'practice', label: 'Practice', color: Colors.primary },
  { key: 'focus', label: 'Focus', color: Colors.focus },
  { key: 'exercise', label: 'Exercise', color: Colors.exercise },
  { key: 'medicine', label: 'Medicine', color: Colors.medicine },
];

const DAY_NAMES = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// ── Helpers ──────────────────────────────────────────────────────────────────

function getStreak(dates: Set<string>, today: string): number {
  let streak = 0;
  const d = new Date(today + 'T00:00:00');
  while (true) {
    const key = d.toISOString().split('T')[0];
    if (!dates.has(key)) break;
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

function getBestStreak(dates: Set<string>): number {
  const sorted = Array.from(dates).sort();
  let best = 0, cur = 0, prev = '';
  for (const d of sorted) {
    if (prev) {
      const prevMs = new Date(prev + 'T00:00:00').getTime();
      const curMs = new Date(d + 'T00:00:00').getTime();
      if (curMs - prevMs === 86400000) { cur++; } else { cur = 1; }
    } else { cur = 1; }
    best = Math.max(best, cur);
    prev = d;
  }
  return best;
}

function getDateRange(days: number): string[] {
  const result: string[] = [];
  const d = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const t = new Date(d);
    t.setDate(t.getDate() - i);
    result.push(t.toISOString().split('T')[0]);
  }
  return result;
}

// Aggregate daily data into weekly buckets (for 30D)
function aggregateWeekly(days: string[], getValue: (date: string) => number): { value: number; label: string }[] {
  const weeks: { value: number; label: string }[] = [];
  for (let i = 0; i < days.length; i += 7) {
    const chunk = days.slice(i, i + 7);
    const sum = chunk.reduce((acc, d) => acc + getValue(d), 0);
    const weekNum = Math.floor(i / 7) + 1;
    weeks.push({ value: Math.round(sum), label: `W${weekNum}` });
  }
  return weeks;
}

// Aggregate daily data into monthly buckets (for 90D)
function aggregateMonthly(days: string[], getValue: (date: string) => number): { value: number; label: string }[] {
  const monthMap: Record<string, number> = {};
  for (const d of days) {
    const monthKey = d.slice(0, 7); // YYYY-MM
    monthMap[monthKey] = (monthMap[monthKey] ?? 0) + getValue(d);
  }
  return Object.entries(monthMap).map(([key, val]) => ({
    value: Math.round(val),
    label: new Date(key + '-01').toLocaleDateString('en-US', { month: 'short' }),
  }));
}

// 10-week heatmap aligned to start-of-week
function buildHeatmap(scores: PracticeScore[], today: string) {
  const d = new Date(today + 'T00:00:00');
  // go back 70 days
  const start = new Date(d);
  start.setDate(start.getDate() - 69);
  const cells: { date: string; avg: number }[] = [];
  for (let i = 0; i < 70; i++) {
    const t = new Date(start);
    t.setDate(t.getDate() + i);
    const key = t.toISOString().split('T')[0];
    const dayScores = scores.filter(s => s.date === key).map(s => s.score);
    cells.push({ date: key, avg: dayScores.length > 0 ? dayScores.reduce((a, b) => a + b, 0) / dayScores.length : 0 });
  }
  return cells;
}

function heatColor(avg: number): string {
  if (avg === 0) return Colors.border;
  if (avg < 4) return '#FF6B6B33';
  if (avg < 7) return '#FFD43B55';
  return Colors.primary + '99';
}

// ─────────────────────────────────────────────────────────────────────────────

export default function AnalyticsScreen() {
  const today = new Date().toISOString().split('T')[0];

  const [activeTab, setActiveTab] = useState<TabKey>('practice');
  const [dateRange, setDateRange] = useState<DateRange>(7);
  const [practiceScores, setPracticeScores] = useState<PracticeScore[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [medicineLogs, setMedicineLogs] = useState<MedicineLog[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [exerciseLogs, setExerciseLogs] = useState<ExerciseLog[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [heatExpanded, setHeatExpanded] = useState(false);

  const loadData = useCallback(async () => {
    const [scores, sessions, meds, logs, exList, exLogs] = await Promise.all([
      practiceStorage.getAll(), focusStorage.getAll(),
      medicineStorage.getAll(), medicineLogStorage.getAll(),
      exerciseStorage.getAll(), exerciseLogStorage.getAll(),
    ]);
    setPracticeScores(scores); setFocusSessions(sessions);
    setMedicines(meds); setMedicineLogs(logs);
    setExercises(exList); setExerciseLogs(exLogs);
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const handleRefresh = async () => {
    setRefreshing(true); await loadData(); setRefreshing(false);
  };

  // ── Date range ────────────────────────────────────────────────────────────
  const rangeDays = getDateRange(dateRange);

  // ── Practice stats ────────────────────────────────────────────────────────
  const allScoreValues = practiceScores.map(s => s.score);
  const avgScore = allScoreValues.length > 0
    ? Math.round(allScoreValues.reduce((a, b) => a + b, 0) / allScoreValues.length * 10) / 10 : 0;

  const scoredDates = new Set(practiceScores.filter(s =>
    PRACTICES.every(p => practiceScores.some(ps => ps.date === s.date && ps.topic === p.id))
  ).map(s => s.date));
  const currentStreak = getStreak(scoredDates, today);
  const bestStreak = getBestStreak(scoredDates);

  const SHOW_WEEKS = heatExpanded ? 10 : 4;
  const heatCells = buildHeatmap(practiceScores, today);
  const visibleCells = heatCells.slice(-(SHOW_WEEKS * 7));
  // Weekday labels for heatmap: derive from first visible cell's day-of-week
  const firstCellDow = visibleCells.length > 0 ? new Date(visibleCells[0].date + 'T00:00:00').getDay() : 0;
  const heatDayLabels = Array.from({ length: 7 }, (_, j) => DAY_NAMES[(firstCellDow + j) % 7]);

  const topicAverages = PRACTICES.map(p => {
    const ts = practiceScores.filter(s => s.topic === p.id).map(s => s.score);
    return { ...p, avg: ts.length > 0 ? Math.round(ts.reduce((a, b) => a + b, 0) / ts.length * 10) / 10 : null, count: ts.length };
  });

  // Practice trend for selected date range
  const practiceTrendData = (() => {
    if (dateRange === 7) {
      const last7 = getLast7Days();
      return last7.map((date, i) => {
        const s = practiceScores.filter(s => s.date === date);
        return { value: s.length > 0 ? Math.round(s.reduce((a, b) => a + b.score, 0) / s.length * 10) / 10 : 0, label: formatDateShort(date) };
      });
    }
    return aggregateWeekly(rangeDays, d => {
      const s = practiceScores.filter(s => s.date === d);
      return s.length > 0 ? s.reduce((a, b) => a + b.score, 0) / s.length : 0;
    });
  })();
  const hasPracticeData = practiceTrendData.some(v => v.value > 0);

  // ── Focus stats ───────────────────────────────────────────────────────────
  const totalFocusTime = focusSessions.filter(s => s.completed).reduce((sum, s) => sum + s.duration, 0);
  const totalFocusSessions = focusSessions.filter(s => s.completed).length;

  const focusTrendData = (() => {
    const getValue = (d: string) => {
      const s = focusSessions.filter(s => s.date === d && s.completed);
      return Math.round(s.reduce((sum, s) => sum + s.duration, 0) / 60);
    };
    if (dateRange === 7) {
      return getLast7Days().map((d, i) => ({ value: getValue(d), label: formatDateShort(d) }));
    }
    if (dateRange === 30) return aggregateWeekly(rangeDays, getValue);
    return aggregateMonthly(rangeDays, getValue);
  })();
  const hasFocusData = focusTrendData.some(v => v.value > 0);

  // ── Exercise stats ────────────────────────────────────────────────────────
  const totalSets = exerciseLogs.reduce((sum, l) => sum + l.count, 0);
  const exerciseRankings = exercises.map(ex => ({
    ...ex,
    total: exerciseLogs.filter(l => l.exerciseId === ex.id).reduce((sum, l) => sum + l.count, 0),
  })).filter(e => e.total > 0).sort((a, b) => b.total - a.total).slice(0, 5);

  const exerciseTrendData = (() => {
    const getValue = (d: string) =>
      exerciseLogs.filter(l => l.date === d).reduce((sum, l) => sum + l.count, 0);
    if (dateRange === 7) {
      return getLast7Days().map(d => ({ value: getValue(d), label: formatDateShort(d) }));
    }
    if (dateRange === 30) return aggregateWeekly(rangeDays, getValue);
    return aggregateMonthly(rangeDays, getValue);
  })();
  const hasExerciseData = exerciseTrendData.some(v => v.value > 0);

  // ── Medicine stats ────────────────────────────────────────────────────────
  const medicineAdherence = medicines.map(med => {
    const medLogs = medicineLogs.filter(l => l.medicineId === med.id);
    const taken = medLogs.filter(l => l.taken).length;
    const pct = medLogs.length > 0 ? Math.round((taken / medLogs.length) * 100) : 0;
    return { ...med, taken, total: medLogs.length, pct };
  });

  // ── KPI values ────────────────────────────────────────────────────────────
  const kpiByTab: Record<TabKey, { label: string; value: string | number; color: string }[]> = {
    practice: [
      { label: 'Avg Score', value: avgScore || '—', color: Colors.primary },
      { label: 'Streak', value: `🔥 ${currentStreak}`, color: Colors.analytics },
      { label: 'Best', value: bestStreak, color: Colors.primaryLight },
    ],
    focus: [
      { label: 'Sessions', value: totalFocusSessions, color: Colors.focus },
      { label: 'Total Time', value: formatDuration(totalFocusTime), color: Colors.focusLight },
    ],
    exercise: [
      { label: 'Total Sets', value: totalSets, color: Colors.exercise },
      { label: 'Exercises', value: exercises.length, color: Colors.exerciseLight },
    ],
    medicine: [
      { label: 'Medicines', value: medicines.length, color: Colors.medicine },
      { label: 'Avg Adherence', value: medicineAdherence.length > 0 ? `${Math.round(medicineAdherence.reduce((a, m) => a + m.pct, 0) / medicineAdherence.length)}%` : '—', color: Colors.medicineLight },
    ],
  };

  // ── Bar chart helpers ─────────────────────────────────────────────────────
  const barWidth = dateRange === 7 ? CHART_W / 7 - 10 : dateRange === 30 ? CHART_W / 5 - 8 : CHART_W / 4 - 8;

  const focusBarData = focusTrendData.map(({ value, label }) => ({
    value, label,
    frontColor: Colors.focus + 'CC',
    topLabelComponent: value > 0 ? () => (
      <Text style={{ fontSize: 9, color: Colors.focus, marginBottom: 2 }}>{value}m</Text>
    ) : undefined,
  }));

  const exerciseBarData = exerciseTrendData.map(({ value, label }) => ({
    value, label,
    frontColor: Colors.exercise + 'CC',
    topLabelComponent: value > 0 ? () => (
      <Text style={{ fontSize: 9, color: Colors.exercise, marginBottom: 2 }}>{value}</Text>
    ) : undefined,
  }));

  const practiceLineData = practiceTrendData.map(({ value, label }) => ({
    value, label, dataPointColor: Colors.primary,
  }));

  const accentColor = TABS.find(t => t.key === activeTab)?.color ?? Colors.primary;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.analytics} />}
      >
        <Text style={styles.title}>Analytics</Text>
        <Text style={styles.subtitle}>Your progress at a glance</Text>

        {/* ── Tab bar ── */}
        <View style={styles.tabBar}>
          {TABS.map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tabBtn,
                activeTab === tab.key && { backgroundColor: tab.color + '20', borderColor: tab.color },
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[
                styles.tabBtnText,
                activeTab === tab.key && { color: tab.color, fontWeight: '700' },
              ]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── KPI strip ── */}
        <View style={styles.kpiRow}>
          {kpiByTab[activeTab].map(kpi => (
            <View key={kpi.label} style={[styles.kpiCard, { borderColor: kpi.color + '50' }]}>
              <Text style={[styles.kpiVal, { color: kpi.color }]}>{kpi.value}</Text>
              <Text style={styles.kpiLbl}>{kpi.label}</Text>
            </View>
          ))}
        </View>

        {/* ── Date range picker (not for practice heatmap) ── */}
        {activeTab !== 'practice' && (
          <View style={styles.rangeRow}>
            {([7, 30, 90] as DateRange[]).map(r => (
              <TouchableOpacity
                key={r}
                style={[
                  styles.rangeBtn,
                  dateRange === r && { backgroundColor: accentColor + '20', borderColor: accentColor },
                ]}
                onPress={() => setDateRange(r)}
              >
                <Text style={[styles.rangeBtnText, dateRange === r && { color: accentColor, fontWeight: '700' }]}>
                  {r}D
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* ══════════════════ PRACTICE TAB ══════════════════ */}
        {activeTab === 'practice' && (
          <>
            {/* Heatmap */}
            <View style={styles.section}>
              <View style={styles.sectionHead}>
                <View>
                  <Text style={styles.sectionTitle}>Practice Heatmap</Text>
                  <Text style={styles.sectionSub}>{SHOW_WEEKS}-week overview</Text>
                </View>
                <TouchableOpacity onPress={() => setHeatExpanded(v => !v)}>
                  <Text style={[styles.expandBtn, { color: Colors.primary }]}>{heatExpanded ? 'Less' : '10wk'}</Text>
                </TouchableOpacity>
              </View>

              {/* Weekday labels */}
              <View style={styles.heatDayRow}>
                {heatDayLabels.map((d, i) => (
                  <Text key={i} style={styles.heatDayLabel}>{d}</Text>
                ))}
              </View>

              <View style={styles.heatGrid}>
                {visibleCells.map((cell, i) => (
                  <View
                    key={i}
                    style={[
                      styles.heatCell,
                      { backgroundColor: heatColor(cell.avg) },
                      cell.avg > 7 && { backgroundColor: Colors.primary + 'BB' },
                    ]}
                  />
                ))}
              </View>
              <View style={styles.heatLegend}>
                <View style={[styles.heatCell, { backgroundColor: Colors.border }]} />
                <Text style={styles.heatLegendText}>No data</Text>
                <View style={[styles.heatCell, { backgroundColor: Colors.primary + 'BB' }]} />
                <Text style={styles.heatLegendText}>High (7+)</Text>
                {currentStreak > 0 && (
                  <Text style={styles.streakBadge}>🔥 {currentStreak} day · best {bestStreak}</Text>
                )}
              </View>
            </View>

            {/* Practice trend */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Practice Trend</Text>
              <Text style={styles.sectionSub}>Daily average score — last 7 days</Text>
              {hasPracticeData ? (
                <LineChart
                  data={practiceLineData}
                  width={CHART_W}
                  height={160}
                  color={Colors.primary}
                  thickness={2}
                  dataPointsColor={Colors.primary}
                  dataPointsRadius={4}
                  startFillColor={Colors.primary + '33'}
                  endFillColor={Colors.primary + '00'}
                  areaChart
                  curved
                  yAxisColor={Colors.border}
                  xAxisColor={Colors.border}
                  yAxisTextStyle={{ color: Colors.textMuted, fontSize: 10 }}
                  xAxisLabelTextStyle={{ color: Colors.textMuted, fontSize: 10 }}
                  maxValue={10}
                  noOfSections={5}
                  rulesColor={Colors.border}
                  rulesType="dashed"
                />
              ) : (
                <View style={styles.empty}><Text style={styles.emptyText}>Score practices to see trends</Text></View>
              )}
              <View style={styles.topicGrid}>
                {topicAverages.map(t => (
                  <View key={t.id} style={styles.topicCard}>
                    <Text style={styles.topicEmoji}>{t.emoji}</Text>
                    <Text style={styles.topicName}>{t.name}</Text>
                    <Text style={[styles.topicAvg, { color: t.color }]}>{t.avg ?? '—'}</Text>
                    <Text style={styles.topicCount}>{t.count} entries</Text>
                  </View>
                ))}
              </View>
            </View>
          </>
        )}

        {/* ══════════════════ FOCUS TAB ══════════════════ */}
        {activeTab === 'focus' && (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <View>
                <Text style={styles.sectionTitle}>Focus Sessions</Text>
                <Text style={styles.sectionSub}>Minutes per day</Text>
              </View>
              <Text style={[styles.accentStat, { color: Colors.focus }]}>{formatDuration(totalFocusTime)}</Text>
            </View>
            {hasFocusData ? (
              <BarChart
                data={focusBarData}
                width={CHART_W}
                height={160}
                barWidth={barWidth}
                barBorderRadius={6}
                yAxisColor={Colors.border}
                xAxisColor={Colors.border}
                yAxisTextStyle={{ color: Colors.textMuted, fontSize: 10 }}
                xAxisLabelTextStyle={{ color: Colors.textMuted, fontSize: 10 }}
                noOfSections={4}
                rulesColor={Colors.border}
                rulesType="dashed"
                isAnimated
              />
            ) : (
              <View style={styles.empty}><Text style={styles.emptyText}>Complete a session to see history</Text></View>
            )}
          </View>
        )}

        {/* ══════════════════ EXERCISE TAB ══════════════════ */}
        {activeTab === 'exercise' && (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <View>
                <Text style={styles.sectionTitle}>Exercise</Text>
                <Text style={styles.sectionSub}>Sets per day</Text>
              </View>
              <Text style={[styles.accentStat, { color: Colors.exercise }]}>{totalSets} total</Text>
            </View>
            {hasExerciseData ? (
              <BarChart
                data={exerciseBarData}
                width={CHART_W}
                height={160}
                barWidth={barWidth}
                barBorderRadius={6}
                yAxisColor={Colors.border}
                xAxisColor={Colors.border}
                yAxisTextStyle={{ color: Colors.textMuted, fontSize: 10 }}
                xAxisLabelTextStyle={{ color: Colors.textMuted, fontSize: 10 }}
                noOfSections={4}
                rulesColor={Colors.border}
                rulesType="dashed"
                isAnimated
              />
            ) : (
              <View style={styles.empty}><Text style={styles.emptyText}>Mark exercises as done to see history</Text></View>
            )}
            {exerciseRankings.length > 0 && (
              <View style={{ marginTop: 16 }}>
                <Text style={[styles.sectionSub, { marginBottom: 8 }]}>Top exercises</Text>
                {exerciseRankings.map((ex, i) => (
                  <View key={ex.id} style={styles.rankRow}>
                    <Text style={styles.rankNum}>#{i + 1}</Text>
                    <Text style={styles.rankName}>{ex.name}</Text>
                    <Text style={[styles.rankVal, { color: Colors.exercise }]}>{ex.total} sets</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* ══════════════════ MEDICINE TAB ══════════════════ */}
        {activeTab === 'medicine' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Medicine Adherence</Text>
            <Text style={styles.sectionSub}>Overall take rate</Text>
            {medicines.length === 0 ? (
              <View style={styles.empty}><Text style={styles.emptyText}>Add medicines to track adherence</Text></View>
            ) : (
              medicineAdherence.map(med => {
                const barColor = med.pct >= 80 ? Colors.medicine : med.pct >= 50 ? Colors.analytics : Colors.error;
                return (
                  <View key={med.id} style={styles.medRow}>
                    <View style={styles.medInfo}>
                      <Text style={styles.medName}>{med.name}</Text>
                      <Text style={styles.medDose}>{med.dose} {med.unit}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', minWidth: 88 }}>
                      <Text style={[styles.medPct, { color: barColor }]}>
                        {med.total > 0 ? `${med.pct}%` : '—'}
                      </Text>
                      <View style={styles.medTrack}>
                        <View style={[styles.medFill, { width: `${med.pct}%` as any, backgroundColor: barColor }]} />
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 48 },
  title: { fontSize: 28, fontWeight: '800', color: Colors.text, marginBottom: 2 },
  subtitle: { fontSize: 15, color: Colors.textMuted, marginBottom: 16 },

  // Tab bar
  tabBar: {
    flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap',
  },
  tabBtn: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1.5, borderColor: Colors.border,
    backgroundColor: Colors.surface2,
  },
  tabBtnText: { fontSize: 13, color: Colors.textMuted, fontWeight: '500' },

  // KPI strip
  kpiRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  kpiCard: {
    flex: 1, backgroundColor: Colors.surface2, borderRadius: 14,
    padding: 12, alignItems: 'center', borderWidth: 1.5,
  },
  kpiVal: { fontSize: 17, fontWeight: '800', marginBottom: 3 },
  kpiLbl: { fontSize: 9, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, textAlign: 'center' },

  // Date range picker
  rangeRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  rangeBtn: {
    paddingHorizontal: 16, paddingVertical: 7,
    borderRadius: 16, borderWidth: 1.5, borderColor: Colors.border,
    backgroundColor: Colors.surface2,
  },
  rangeBtnText: { fontSize: 13, color: Colors.textMuted, fontWeight: '500' },

  // Section
  section: {
    backgroundColor: Colors.surface, borderRadius: 20, padding: 18,
    marginBottom: 16, borderWidth: 1, borderColor: Colors.border,
  },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 2 },
  sectionSub: { fontSize: 12, color: Colors.textMuted },
  accentStat: { fontSize: 14, fontWeight: '700' },
  expandBtn: { fontSize: 12, fontWeight: '600' },

  // Heatmap
  heatDayRow: {
    flexDirection: 'row', marginBottom: 4,
  },
  heatDayLabel: {
    width: (CHART_W - 3 * 6) / 7,
    fontSize: 9, color: Colors.textDisabled, fontWeight: '600',
    textAlign: 'center',
  },
  heatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginBottom: 10 },
  heatCell: { width: (CHART_W - 3 * 6) / 7, aspectRatio: 1, borderRadius: 3 },
  heatLegend: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  heatLegendText: { fontSize: 10, color: Colors.textDisabled, marginRight: 8 },
  streakBadge: { fontSize: 11, color: Colors.analytics, fontWeight: '600' },

  // Topic grid
  topicGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  topicCard: {
    width: (CHART_W - 10) / 2, backgroundColor: Colors.surfaceElevated,
    borderRadius: 14, padding: 14, alignItems: 'center',
  },
  topicEmoji: { fontSize: 22, marginBottom: 4 },
  topicName: { fontSize: 11, fontWeight: '600', color: Colors.textMuted, marginBottom: 4 },
  topicAvg: { fontSize: 24, fontWeight: '800', marginBottom: 2 },
  topicCount: { fontSize: 10, color: Colors.textDisabled },

  // Empty
  empty: {
    height: 90, alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surfaceElevated, borderRadius: 12,
  },
  emptyText: { fontSize: 13, color: Colors.textDisabled },

  // Rank rows
  rankRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  rankNum: { fontSize: 12, color: Colors.textDisabled, fontWeight: '700', width: 22 },
  rankName: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.text },
  rankVal: { fontSize: 13, fontWeight: '700' },

  // Medicine
  medRow: {
    flexDirection: 'row', alignItems: 'center', marginBottom: 14,
    paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  medInfo: { flex: 1 },
  medName: { fontSize: 15, fontWeight: '600', color: Colors.text, marginBottom: 2 },
  medDose: { fontSize: 12, color: Colors.textMuted },
  medPct: { fontSize: 17, fontWeight: '800', marginBottom: 5 },
  medTrack: { width: 80, height: 6, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden' },
  medFill: { height: '100%', borderRadius: 3 },
});
