import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet, Alert } from 'react-native';
import { Colors } from '../../constants/Colors';
import { PracticeDefinition } from '../../constants/practices';

interface Props {
  practice: PracticeDefinition;
  score?: number;
  isToday: boolean;
  isCustom?: boolean;
  onPress: () => void;
  onDelete?: () => void;
}

function getScoreColor(s: number): string {
  if (s <= 3) return '#FF6B6B';
  if (s <= 5) return '#FFD43B';
  if (s <= 7) return '#74C0FC';
  return '#51CF66';
}

function getScoreLabel(s: number): string {
  if (s <= 3) return 'Low';
  if (s <= 5) return 'Mid';
  if (s <= 7) return 'Good';
  return 'High';
}

export function PracticeCard({ practice, score, isToday, isCustom, onPress, onDelete }: Props) {
  const hasScore = score !== undefined && score > 0;
  const scoreColor = hasScore ? getScoreColor(score) : practice.color;

  const handleDelete = () => {
    Alert.alert(
      'Remove Practice',
      `Remove "${practice.name}"? Past scores won't be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: onDelete },
      ]
    );
  };

  const canPress = isToday || hasScore;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        hasScore && { borderColor: scoreColor + '50' },
        !isToday && !hasScore && styles.cardMissed,
      ]}
      onPress={canPress ? onPress : undefined}
      activeOpacity={0.78}
    >
      {/* Colored left bar — fills proportionally to score */}
      <View style={styles.leftBar}>
        {/* full track */}
        <View style={[styles.barTrack, { backgroundColor: practice.color + '18' }]} />
        {/* filled portion */}
        {hasScore && (
          <View
            style={[
              styles.barFill,
              {
                backgroundColor: scoreColor,
                height: `${(score / 10) * 100}%` as any,
              },
            ]}
          />
        )}
      </View>

      {/* Emoji */}
      <View style={[styles.iconWrap, { backgroundColor: practice.color + '18' }]}>
        <Text style={styles.emoji}>{practice.emoji}</Text>
      </View>

      {/* Text */}
      <View style={styles.content}>
        <View style={styles.nameRow}>
          <Text style={styles.name}>{practice.name}</Text>
          {isCustom && (
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={handleDelete}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.deleteBtnText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.desc} numberOfLines={1}>{practice.description}</Text>
      </View>

      {/* Right: score or CTA */}
      <View style={styles.right}>
        {hasScore ? (
          <View style={styles.scorePill}>
            <Text style={[styles.scoreNum, { color: scoreColor }]}>{score}</Text>
            <Text style={[styles.scoreDenom, { color: scoreColor + '80' }]}>/10</Text>
          </View>
        ) : isToday ? (
          <View style={[styles.ctaPill, { borderColor: practice.color + '80', backgroundColor: practice.color + '12' }]}>
            <Text style={[styles.ctaText, { color: practice.color }]}>Score</Text>
          </View>
        ) : (
          <Text style={styles.missedText}>—</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface2,
    borderRadius: 18,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    minHeight: 72,
  },
  cardMissed: { opacity: 0.4 },

  leftBar: {
    width: 4,
    alignSelf: 'stretch',
    position: 'relative',
    overflow: 'hidden',
  },
  barTrack: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
  },
  barFill: {
    position: 'absolute',
    left: 0, right: 0, bottom: 0,
    borderTopRightRadius: 2,
    borderTopLeftRadius: 2,
  },

  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
    marginRight: 12,
  },
  emoji: { fontSize: 22 },

  content: { flex: 1, paddingRight: 8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  name: { fontSize: 15, fontWeight: '700', color: Colors.text, flex: 1 },
  desc: { fontSize: 12, color: Colors.textMuted, lineHeight: 16 },

  deleteBtn: { padding: 2 },
  deleteBtnText: { fontSize: 12, color: Colors.textDisabled },

  right: { paddingRight: 14, alignItems: 'flex-end' },
  scorePill: { flexDirection: 'row', alignItems: 'baseline', gap: 1 },
  scoreNum: { fontSize: 22, fontWeight: '800' },
  scoreDenom: { fontSize: 11, fontWeight: '600' },
  ctaPill: {
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 20, borderWidth: 1.5,
  },
  ctaText: { fontSize: 13, fontWeight: '700' },
  missedText: { fontSize: 16, color: Colors.textDisabled, fontWeight: '600' },
});
