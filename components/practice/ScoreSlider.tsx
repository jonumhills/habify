import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Colors } from '../../constants/Colors';

interface Props {
  value: number; // 0 = unset, 1–10 = score
  onChange: (value: number) => void;
  color: string;
}

const { width } = Dimensions.get('window');
const BTN_SIZE = Math.floor((width - 48 - 36) / 5); // 5 per row, 24px side padding + 4 gaps of 9px

const SCORE_LABELS: Record<number, string> = {
  1: 'Very rough day',   2: 'Really hard',    3: 'Below average',
  4: 'Slightly off',     5: 'Average day',    6: 'Decent day',
  7: 'Good day',         8: 'Really good',    9: 'Amazing day',
  10: 'Perfect day',
};

const ANCHORS: Record<number, string> = { 1: '😔', 5: '😊', 10: '🔥' };

function getScoreColor(score: number): string {
  if (score <= 3) return '#FF6B6B';
  if (score <= 5) return '#FFD43B';
  if (score <= 7) return '#74C0FC';
  return '#51CF66';
}

// Numbers split into two rows: [1–5] and [6–10]
const ROW1 = [1, 2, 3, 4, 5];
const ROW2 = [6, 7, 8, 9, 10];

export function ScoreSlider({ value, onChange, color }: Props) {
  const hasValue = value > 0;
  const activeColor = hasValue ? getScoreColor(value) : Colors.textDisabled;

  return (
    <View style={styles.root}>
      {/* Score display */}
      <View style={styles.scoreDisplay}>
        <Text style={[styles.scoreNum, { color: hasValue ? activeColor : Colors.textDisabled }]}>
          {hasValue ? value : '—'}
        </Text>
        <View style={styles.scoreMeta}>
          <Text style={styles.scoreOutOf}>/10</Text>
          {hasValue && (
            <Text style={[styles.scoreLabel, { color: activeColor }]}>
              {SCORE_LABELS[value]}
            </Text>
          )}
        </View>
      </View>

      {/* Row 1: 1–5 */}
      <View style={styles.row}>
        {ROW1.map(n => {
          const selected = n === value;
          const nColor = getScoreColor(n);
          return (
            <TouchableOpacity
              key={n}
              style={[
                styles.btn,
                selected
                  ? { backgroundColor: nColor, borderColor: nColor }
                  : { backgroundColor: Colors.surfaceElevated, borderColor: Colors.border },
              ]}
              onPress={() => onChange(n)}
              activeOpacity={0.7}
            >
              {ANCHORS[n] ? (
                <Text style={styles.anchor}>{ANCHORS[n]}</Text>
              ) : null}
              <Text style={[styles.btnNum, selected && styles.btnNumSelected]}>
                {n}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Row 2: 6–10 */}
      <View style={styles.row}>
        {ROW2.map(n => {
          const selected = n === value;
          const nColor = getScoreColor(n);
          return (
            <TouchableOpacity
              key={n}
              style={[
                styles.btn,
                selected
                  ? { backgroundColor: nColor, borderColor: nColor }
                  : { backgroundColor: Colors.surfaceElevated, borderColor: Colors.border },
              ]}
              onPress={() => onChange(n)}
              activeOpacity={0.7}
            >
              {ANCHORS[n] ? (
                <Text style={styles.anchor}>{ANCHORS[n]}</Text>
              ) : null}
              <Text style={[styles.btnNum, selected && styles.btnNumSelected]}>
                {n}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Anchor labels */}
      <View style={styles.anchors}>
        <Text style={styles.anchorLabel}>Rough</Text>
        <Text style={styles.anchorLabel}>Okay</Text>
        <Text style={styles.anchorLabel}>Perfect</Text>
      </View>

      {!hasValue && (
        <Text style={styles.hint}>Tap a number to score</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%', paddingVertical: 4 },

  scoreDisplay: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 28,
  },
  scoreNum: {
    fontSize: 80,
    fontWeight: '800',
    lineHeight: 80,
    letterSpacing: -3,
  },
  scoreMeta: { marginLeft: 10, paddingBottom: 10, gap: 4 },
  scoreOutOf: { fontSize: 20, color: Colors.textMuted, fontWeight: '600' },
  scoreLabel: { fontSize: 14, fontWeight: '700' },

  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  btn: {
    width: BTN_SIZE,
    height: BTN_SIZE,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  anchor: {
    fontSize: 14,
    position: 'absolute',
    top: 4,
  },
  btnNum: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textMuted,
    marginTop: 8,
  },
  btnNumSelected: {
    color: Colors.white,
    fontWeight: '800',
  },

  anchors: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 0,
    marginTop: 4,
    marginBottom: 4,
  },
  anchorLabel: {
    fontSize: 11,
    color: Colors.textDisabled,
    fontWeight: '500',
  },

  hint: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textDisabled,
    marginTop: 12,
    letterSpacing: 0.3,
  },
});
