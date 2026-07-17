import React, { useState, useEffect } from 'react';
import {
  Modal, View, Text, TouchableOpacity, ScrollView, StyleSheet,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Colors } from '../../constants/Colors';
import { PracticeDefinition } from '../../constants/practices';
import { PracticeScore } from '../../types';
import { ScoreModal } from './ScoreModal';

interface Props {
  visible: boolean;
  date: string;
  practices: PracticeDefinition[];
  scores: PracticeScore[];
  onSaveScore: (entry: PracticeScore) => Promise<void>;
  onClose: () => void;
}

function formatDisplayDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  });
}

export function DayEditSheet({ visible, date, practices, scores, onSaveScore, onClose }: Props) {
  const [editingPractice, setEditingPractice] = useState<PracticeDefinition | null>(null);
  const [localScores, setLocalScores] = useState<Record<string, number>>({});

  // Sync from parent scores whenever the sheet opens or scores change
  useEffect(() => {
    const map: Record<string, number> = {};
    scores.forEach(s => { map[s.topic] = s.score; });
    setLocalScores(map);
  }, [scores, visible]);

  const handleSaveScore = async (score: number) => {
    if (!editingPractice) return;
    const entry: PracticeScore = {
      id: `${date}_${editingPractice.id}`,
      date,
      topic: editingPractice.id,
      score,
      timestamp: Date.now(),
    };
    // Update score badge immediately — sheet stays open
    setLocalScores(prev => ({ ...prev, [editingPractice.id]: score }));
    setEditingPractice(null);
    // Persist in background
    await onSaveScore(entry);
  };

  const scored = practices.filter(p => localScores[p.id] !== undefined).length;

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1 }}>
        {/* Backdrop — closes sheet */}
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
          {/* Sheet — absorb taps so backdrop doesn't close it */}
          <TouchableOpacity activeOpacity={1} style={styles.sheet}>
            <View style={styles.handle} />

            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Text style={styles.dateLabel}>{formatDisplayDate(date)}</Text>
                <Text style={styles.subtitle}>{scored}/{practices.length} scored — tap any to edit</Text>
              </View>
              <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                <Text style={styles.closeBtnText}>Done</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
              {practices.map(practice => {
                const score = localScores[practice.id];
                const hasScore = score !== undefined;
                return (
                  <TouchableOpacity
                    key={practice.id}
                    style={styles.row}
                    onPress={() => setEditingPractice(practice)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.emojiRing, { backgroundColor: practice.color + '20' }]}>
                      <Text style={styles.emoji}>{practice.emoji}</Text>
                    </View>
                    <View style={styles.rowInfo}>
                      <Text style={styles.rowName}>{practice.name}</Text>
                      <Text style={styles.rowDesc}>{practice.description}</Text>
                    </View>
                    <View style={styles.scoreArea}>
                      {hasScore ? (
                        <View style={[styles.scoreBadge, { backgroundColor: practice.color + '25', borderColor: practice.color + '60' }]}>
                          <Text style={[styles.scoreText, { color: practice.color }]}>{score}</Text>
                        </View>
                      ) : (
                        <View style={styles.addScoreBadge}>
                          <Text style={styles.addScoreText}>+ Score</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
              <View style={{ height: 24 }} />
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>

        {/* ScoreModal renders on top — sheet stays open behind it */}
        {editingPractice && (
          <ScoreModal
            visible={true}
            practice={editingPractice}
            existingScore={localScores[editingPractice.id]}
            onSave={handleSaveScore}
            onClose={() => setEditingPractice(null)}
          />
        )}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingTop: 12, paddingHorizontal: 20, maxHeight: '80%',
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 16,
  },
  header: {
    flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16,
  },
  dateLabel: { fontSize: 17, fontWeight: '700', color: Colors.text, marginBottom: 3 },
  subtitle: { fontSize: 13, color: Colors.textMuted },
  closeBtn: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12,
    backgroundColor: Colors.primary + '20', borderWidth: 1, borderColor: Colors.primary,
    marginTop: 2,
  },
  closeBtnText: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  list: { flexGrow: 0 },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 12,
  },
  emojiRing: {
    width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
  },
  emoji: { fontSize: 22 },
  rowInfo: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: '600', color: Colors.text, marginBottom: 2 },
  rowDesc: { fontSize: 12, color: Colors.textMuted, lineHeight: 16 },
  scoreArea: { alignItems: 'flex-end' },
  scoreBadge: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, borderWidth: 1,
  },
  scoreText: { fontSize: 18, fontWeight: '800' },
  addScoreBadge: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10,
    backgroundColor: Colors.primary + '20', borderWidth: 1, borderColor: Colors.primary + '50',
  },
  addScoreText: { fontSize: 12, fontWeight: '600', color: Colors.primary },
});
