import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '../../constants/Colors';
import { PRACTICES } from '../../constants/practices';
import { PracticeScore } from '../../types';

interface Props {
  scores: PracticeScore[];
  onSelectDate: (date: string) => void;
  selectedDate: string;
  today: string;
}

const DOW = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function CalendarView({ scores, onSelectDate, selectedDate, today }: Props) {
  const todayDate = new Date(today + 'T00:00:00');
  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long', year: 'numeric',
  });

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };

  const nextMonth = () => {
    const nowYear = todayDate.getFullYear();
    const nowMonth = todayDate.getMonth();
    if (viewYear > nowYear || (viewYear === nowYear && viewMonth >= nowMonth)) return;
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const isNextDisabled = viewYear > todayDate.getFullYear() ||
    (viewYear === todayDate.getFullYear() && viewMonth >= todayDate.getMonth());

  // Build day cells
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: (number | null)[] = Array(firstDay).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const toDateStr = (day: number) =>
    `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const isFuture = (day: number) => toDateStr(day) > today;
  const isToday = (day: number) => toDateStr(day) === today;

  const scoresForDay = (day: number): PracticeScore[] =>
    scores.filter(s => s.date === toDateStr(day));

  const scoredTopics = (day: number) => new Set(scoresForDay(day).map(s => s.topic));

  return (
    <View style={styles.container}>
      {/* Month header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.navBtn} onPress={prevMonth}>
          <Text style={styles.navArrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{monthLabel}</Text>
        <TouchableOpacity
          style={[styles.navBtn, isNextDisabled && styles.navBtnDisabled]}
          onPress={nextMonth}
          disabled={isNextDisabled}
        >
          <Text style={[styles.navArrow, isNextDisabled && styles.navArrowDisabled]}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Day of week labels */}
      <View style={styles.dowRow}>
        {DOW.map(d => (
          <Text key={d} style={styles.dowLabel}>{d}</Text>
        ))}
      </View>

      {/* Day grid */}
      <View style={styles.grid}>
        {cells.map((day, i) => {
          if (!day) return <View key={`empty-${i}`} style={styles.cell} />;
          const dateStr = toDateStr(day);
          const future = isFuture(day);
          const todayCell = isToday(day);
          const selected = dateStr === selectedDate;
          const topics = scoredTopics(day);
          const allScored = topics.size === PRACTICES.length;
          const someScored = topics.size > 0;
          const isPast = !future && !todayCell;

          return (
            <TouchableOpacity
              key={day}
              style={[
                styles.cell,
                todayCell && styles.cellToday,
                selected && styles.cellSelected,
                future && styles.cellFuture,
              ]}
              onPress={() => !future && onSelectDate(dateStr)}
              disabled={future}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.dayNum,
                todayCell && styles.dayNumToday,
                selected && styles.dayNumSelected,
                future && styles.dayNumFuture,
              ]}>
                {day}
              </Text>
              <View style={styles.dots}>
                {allScored ? (
                  <View style={[styles.dotFull, { backgroundColor: Colors.primary }]} />
                ) : someScored ? (
                  <>
                    {Array.from(topics).slice(0, 3).map(t => {
                      const p = PRACTICES.find(pr => pr.id === t);
                      return p ? (
                        <View key={t} style={[styles.dot, { backgroundColor: p.color }]} />
                      ) : null;
                    })}
                  </>
                ) : isPast ? (
                  <View style={[styles.dot, { backgroundColor: Colors.border }]} />
                ) : null}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dotFull, { backgroundColor: Colors.primary }]} />
          <Text style={styles.legendText}>All scored</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: Colors.primary }]} />
          <Text style={styles.legendText}>Partial</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: Colors.border }]} />
          <Text style={styles.legendText}>Missed</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  navBtn: { padding: 8 },
  navBtnDisabled: { opacity: 0.3 },
  navArrow: { fontSize: 28, color: Colors.text, fontWeight: '300', lineHeight: 30 },
  navArrowDisabled: { color: Colors.textDisabled },
  monthLabel: { fontSize: 16, fontWeight: '700', color: Colors.text },
  dowRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  dowLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 0.85,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    padding: 2,
  },
  cellToday: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  cellSelected: {
    backgroundColor: Colors.primary + '25',
  },
  cellFuture: {
    opacity: 0.25,
  },
  dayNum: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.text,
  },
  dayNumToday: { color: Colors.primary, fontWeight: '800' },
  dayNumSelected: { color: Colors.primaryLight, fontWeight: '700' },
  dayNumFuture: { color: Colors.textDisabled },
  dots: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 3,
    height: 5,
    alignItems: 'center',
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  dotFull: {
    width: 6,
    height: 4,
    borderRadius: 2,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendText: { fontSize: 11, color: Colors.textMuted },
});
