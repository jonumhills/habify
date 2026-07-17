import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '../../constants/Colors';

interface Props {
  /** dates that have any recorded activity (YYYY-MM-DD) */
  activeDates: Set<string>;
  accentColor: string;
  onSelectDate: (date: string) => void;
  selectedDate: string;
  today: string;
}

const DOW = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function HistoryCalendar({ activeDates, accentColor, onSelectDate, selectedDate, today }: Props) {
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
    if (viewYear > todayDate.getFullYear() ||
      (viewYear === todayDate.getFullYear() && viewMonth >= todayDate.getMonth())) return;
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const isNextDisabled = viewYear > todayDate.getFullYear() ||
    (viewYear === todayDate.getFullYear() && viewMonth >= todayDate.getMonth());

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: (number | null)[] = Array(firstDay).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const pad = (n: number) => String(n).padStart(2, '0');
  const toDateStr = (day: number) =>
    `${viewYear}-${pad(viewMonth + 1)}-${pad(day)}`;

  return (
    <View style={[styles.container, { borderColor: accentColor + '30' }]}>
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

      <View style={styles.dowRow}>
        {DOW.map(d => <Text key={d} style={styles.dowLabel}>{d}</Text>)}
      </View>

      <View style={styles.grid}>
        {cells.map((day, i) => {
          if (!day) return <View key={`e-${i}`} style={styles.cell} />;
          const dateStr = toDateStr(day);
          const future = dateStr > today;
          const isToday = dateStr === today;
          const isSelected = dateStr === selectedDate;
          const hasActivity = activeDates.has(dateStr);

          return (
            <TouchableOpacity
              key={day}
              style={[
                styles.cell,
                isToday && [styles.cellToday, { borderColor: accentColor }],
                isSelected && [styles.cellSelected, { backgroundColor: accentColor + '25' }],
                future && styles.cellFuture,
              ]}
              onPress={() => !future && onSelectDate(dateStr)}
              disabled={future}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.dayNum,
                isToday && { color: accentColor, fontWeight: '800' },
                isSelected && { color: accentColor, fontWeight: '700' },
                future && styles.dayNumFuture,
              ]}>
                {day}
              </Text>
              {hasActivity && !future && (
                <View style={[styles.dot, { backgroundColor: isSelected ? accentColor : accentColor + '80' }]} />
              )}
              {!hasActivity && !future && !isToday && (
                <View style={[styles.dot, { backgroundColor: Colors.border }]} />
              )}
            </TouchableOpacity>
          );
        })}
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
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  navBtn: { padding: 8 },
  navBtnDisabled: { opacity: 0.3 },
  navArrow: { fontSize: 28, color: Colors.text, fontWeight: '300', lineHeight: 30 },
  navArrowDisabled: { color: Colors.textDisabled },
  monthLabel: { fontSize: 15, fontWeight: '700', color: Colors.text },
  dowRow: { flexDirection: 'row', marginBottom: 4 },
  dowLabel: {
    flex: 1, textAlign: 'center', fontSize: 10,
    fontWeight: '600', color: Colors.textMuted, textTransform: 'uppercase',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: `${100 / 7}%` as any,
    aspectRatio: 0.85,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    padding: 2,
  },
  cellToday: { borderWidth: 1.5 },
  cellSelected: {},
  cellFuture: { opacity: 0.25 },
  dayNum: { fontSize: 12, fontWeight: '500', color: Colors.text },
  dayNumFuture: { color: Colors.textDisabled },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 2 },
});
