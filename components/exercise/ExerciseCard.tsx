import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '../../constants/Colors';
import { MUSCLE_COLORS } from '../../constants/exercises';
import { Exercise, ExerciseLog } from '../../types';

const TARGET_SETS = 3;

interface Props {
  exercise: Exercise;
  log?: ExerciseLog;
  onMarkDone: () => void;
  onEdit?: () => void;
}

export function ExerciseCard({ exercise, log, onMarkDone, onEdit }: Props) {
  const count = log?.count ?? 0;
  const pct = Math.min(count / TARGET_SETS, 1);
  const atGoal = count >= TARGET_SETS;
  const ringColor = atGoal ? Colors.medicine : Colors.exercise;

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.info}>
          <Text style={styles.name}>{exercise.name}</Text>
          <View style={styles.tags}>
            {exercise.muscles.map(m => (
              <View key={m} style={[styles.tag, { backgroundColor: (MUSCLE_COLORS[m] ?? Colors.exercise) + '25' }]}>
                <Text style={[styles.tagText, { color: MUSCLE_COLORS[m] ?? Colors.exercise }]}>
                  {m}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Tappable progress ring */}
        <TouchableOpacity style={styles.ringWrap} onPress={onMarkDone} activeOpacity={0.75}>
          <View style={[styles.ringOuter, { borderColor: atGoal ? ringColor : Colors.borderStrong }]}>
            {/* Radial fill approximation */}
            {count > 0 && (
              <View
                style={[
                  styles.ringFill,
                  { width: `${pct * 100}%` as any, backgroundColor: ringColor + '28' },
                ]}
              />
            )}
            <View style={styles.ringCenter}>
              {atGoal ? (
                <Text style={[styles.ringDone, { color: ringColor }]}>✓</Text>
              ) : (
                <View style={styles.ringTextRow}>
                  <Text style={[styles.ringCount, { color: count > 0 ? Colors.exercise : Colors.textDisabled }]}>
                    {count}
                  </Text>
                  <Text style={styles.ringOf}>/{TARGET_SETS}</Text>
                </View>
              )}
            </View>
          </View>
          <Text style={[styles.ringSub, atGoal && { color: ringColor }]}>
            {atGoal ? 'Goal!' : 'sets'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Thin progress bar below content */}
      {count > 0 && (
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${pct * 100}%` as any, backgroundColor: ringColor }]} />
        </View>
      )}

      {exercise.isCustom && onEdit && (
        <TouchableOpacity style={styles.editRow} onPress={onEdit}>
          <Text style={styles.editText}>Edit</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface2, borderRadius: 18,
    padding: 16, marginBottom: 10, borderWidth: 1, borderColor: Colors.border,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  info: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 8 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  tagText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },

  // Ring
  ringWrap: { alignItems: 'center', gap: 4 },
  ringOuter: {
    width: 58, height: 58, borderRadius: 29, borderWidth: 3,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  ringFill: {
    position: 'absolute', left: 0, top: 0, height: '100%',
  },
  ringCenter: { alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  ringTextRow: { flexDirection: 'row', alignItems: 'baseline' },
  ringCount: { fontSize: 18, fontWeight: '800' },
  ringOf: { fontSize: 11, color: Colors.textDisabled, fontWeight: '600', marginLeft: 1 },
  ringDone: { fontSize: 24, fontWeight: '800' },
  ringSub: {
    fontSize: 10, color: Colors.textMuted, fontWeight: '700',
    textTransform: 'uppercase', letterSpacing: 0.5,
  },

  progressTrack: {
    height: 3, backgroundColor: Colors.border, borderRadius: 2,
    overflow: 'hidden', marginTop: 12,
  },
  progressFill: { height: '100%', borderRadius: 2 },

  editRow: {
    marginTop: 10, paddingTop: 10,
    borderTopWidth: 1, borderTopColor: Colors.border, alignItems: 'flex-end',
  },
  editText: { fontSize: 13, color: Colors.exercise, fontWeight: '600' },
});
