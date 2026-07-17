import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { PracticeDefinition } from '../../constants/practices';

interface Props {
  visible: boolean;
  onSave: (practice: PracticeDefinition) => void;
  onClose: () => void;
}

const EMOJI_OPTIONS = [
  '🧠', '💪', '🎨', '🌟', '🔥', '💡', '🌱', '🏃',
  '📚', '❤️', '🌊', '🎵', '🕊️', '🦋', '⚡', '🌙',
  '🏆', '🎭', '🧬', '🌺', '🎯', '🧩', '🌿', '💫',
];

const COLOR_OPTIONS = [
  '#7B68EE', '#4DABF7', '#51CF66', '#FFD43B',
  '#FF6B6B', '#F783AC', '#FF8C42', '#CC5DE8',
  '#20C997', '#74C0FC', '#FFA94D', '#A9E34B',
];

export function AddPracticeModal({ visible, onSave, onClose }: Props) {
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(EMOJI_OPTIONS[0]);
  const [color, setColor] = useState(COLOR_OPTIONS[0]);
  const [description, setDescription] = useState('');

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Missing name', 'Please give your practice a name.');
      return;
    }
    const practice: PracticeDefinition = {
      id: `custom_${Date.now()}`,
      name: name.trim(),
      emoji,
      color,
      description: description.trim() || `How well did you practice ${name.trim()} today?`,
    };
    onSave(practice);
    resetForm();
  };

  const resetForm = () => {
    setName('');
    setEmoji(EMOJI_OPTIONS[0]);
    setColor(COLOR_OPTIONS[0]);
    setDescription('');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>New Practice</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeBtn}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Preview */}
            <View style={[styles.preview, { backgroundColor: color + '15', borderColor: color + '40' }]}>
              <View style={[styles.previewEmoji, { backgroundColor: color + '25' }]}>
                <Text style={styles.previewEmojiText}>{emoji}</Text>
              </View>
              <View style={styles.previewInfo}>
                <Text style={[styles.previewName, { color }]}>
                  {name || 'Practice Name'}
                </Text>
                <Text style={styles.previewDesc} numberOfLines={1}>
                  {description || `How well did you practice this today?`}
                </Text>
              </View>
            </View>

            {/* Name */}
            <Text style={styles.label}>Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Discipline, Joy, Courage..."
              placeholderTextColor={Colors.textDisabled}
              autoCapitalize="words"
              maxLength={24}
            />

            {/* Description */}
            <Text style={styles.label}>Description (optional)</Text>
            <TextInput
              style={styles.input}
              value={description}
              onChangeText={setDescription}
              placeholder="How will you measure this today?"
              placeholderTextColor={Colors.textDisabled}
              maxLength={80}
            />

            {/* Emoji */}
            <Text style={styles.label}>Icon</Text>
            <View style={styles.emojiGrid}>
              {EMOJI_OPTIONS.map(e => (
                <TouchableOpacity
                  key={e}
                  style={[styles.emojiBtn, emoji === e && { backgroundColor: color + '30', borderColor: color }]}
                  onPress={() => setEmoji(e)}
                >
                  <Text style={styles.emojiBtnText}>{e}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Color */}
            <Text style={styles.label}>Color</Text>
            <View style={styles.colorGrid}>
              {COLOR_OPTIONS.map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.colorBtn, { backgroundColor: c }, color === c && styles.colorBtnSelected]}
                  onPress={() => setColor(c)}
                >
                  {color === c && <Text style={styles.colorCheck}>✓</Text>}
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: color }]} onPress={handleSave}>
              <Text style={styles.saveBtnText}>Add Practice</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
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
    maxHeight: '92%',
    paddingBottom: 48,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },
  closeBtn: {
    fontSize: 18,
    color: Colors.textMuted,
    padding: 4,
  },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    gap: 12,
  },
  previewEmoji: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewEmojiText: { fontSize: 24 },
  previewInfo: { flex: 1 },
  previewName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 3,
  },
  previewDesc: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  input: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: Colors.text,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  emojiBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  emojiBtnText: { fontSize: 22 },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 28,
  },
  colorBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorBtnSelected: {
    borderWidth: 3,
    borderColor: Colors.white,
  },
  colorCheck: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '800',
  },
  saveBtn: {
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.white,
  },
});
