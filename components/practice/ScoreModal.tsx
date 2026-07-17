import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Colors } from '../../constants/Colors';
import { PracticeDefinition } from '../../constants/practices';
import { ScoreSlider } from './ScoreSlider';

interface Props {
  visible: boolean;
  practice: PracticeDefinition;
  existingScore?: number;
  onSave: (score: number) => void;
  onClose: () => void;
}

export function ScoreModal({ visible, practice, existingScore, onSave, onClose }: Props) {
  const [score, setScore] = useState<number>(existingScore ?? 0);

  const handleSave = () => {
    if (score > 0) onSave(score);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <View style={[styles.emojiRing, { backgroundColor: practice.color + '20' }]}>
              <Text style={styles.emoji}>{practice.emoji}</Text>
            </View>
            <View style={styles.headerText}>
              <Text style={styles.title}>{practice.name}</Text>
              <Text style={styles.description}>{practice.description}</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Slider */}
          <View style={styles.sliderSection}>
            <ScoreSlider
              value={score}
              onChange={setScore}
              color={practice.color}
            />
          </View>

          {/* Save */}
          <TouchableOpacity
            style={[
              styles.saveBtn,
              score > 0
                ? { backgroundColor: practice.color }
                : styles.saveBtnDisabled,
            ]}
            onPress={handleSave}
            disabled={score === 0}
          >
            <Text style={styles.saveBtnText}>
              {existingScore ? 'Update Score' : 'Save Score'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 44,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
    gap: 12,
  },
  emojiRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 28,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 3,
  },
  description: {
    fontSize: 13,
    color: Colors.textMuted,
    lineHeight: 18,
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 16,
    color: Colors.textMuted,
  },
  sliderSection: {
    marginBottom: 32,
  },
  saveBtn: {
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    backgroundColor: Colors.border,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.white,
  },
});
