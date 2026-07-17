import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { ALL_MUSCLES, MUSCLE_COLORS } from '../../constants/exercises';
import { Exercise } from '../../types';

interface Props {
  visible: boolean;
  editing?: Exercise | null;
  onSave: (exercise: Exercise) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

export function AddExerciseModal({ visible, editing, onSave, onDelete, onClose }: Props) {
  const [name, setName] = useState('');
  const [selectedMuscles, setSelectedMuscles] = useState<string[]>([]);

  useEffect(() => {
    if (visible) {
      setName(editing?.name ?? '');
      setSelectedMuscles(editing?.muscles ?? []);
    }
  }, [visible, editing]);

  const toggleMuscle = (m: string) => {
    setSelectedMuscles(prev =>
      prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m]
    );
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed || selectedMuscles.length === 0) return;
    const exercise: Exercise = {
      id: editing?.id ?? `custom_${Date.now()}`,
      name: trimmed,
      muscles: selectedMuscles,
      isCustom: true,
      createdAt: editing?.createdAt ?? Date.now(),
    };
    onSave(exercise);
  };

  const isValid = name.trim().length > 0 && selectedMuscles.length > 0;

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>{editing ? 'Edit Exercise' : 'New Exercise'}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Exercise Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Pull Ups"
              placeholderTextColor={Colors.textDisabled}
              autoFocus={!editing}
              returnKeyType="done"
            />

            <Text style={styles.label}>Muscle Groups</Text>
            <Text style={styles.hint}>Select all that apply</Text>
            <View style={styles.muscleGrid}>
              {ALL_MUSCLES.map(m => {
                const selected = selectedMuscles.includes(m);
                const color = MUSCLE_COLORS[m] ?? Colors.primary;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[
                      styles.muscleTag,
                      selected
                        ? { backgroundColor: color + '30', borderColor: color }
                        : { backgroundColor: Colors.background, borderColor: Colors.border },
                    ]}
                    onPress={() => toggleMuscle(m)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.muscleTagText, { color: selected ? color : Colors.textMuted }]}>
                      {m}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {editing && onDelete && (
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => onDelete(editing.id)}
              >
                <Text style={styles.deleteBtnText}>Delete Exercise</Text>
              </TouchableOpacity>
            )}

            <View style={{ height: 20 }} />
          </ScrollView>

          <TouchableOpacity
            style={[styles.saveBtn, !isValid && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={!isValid}
          >
            <Text style={styles.saveBtnText}>{editing ? 'Update' : 'Add Exercise'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingHorizontal: 20,
    maxHeight: '85%',
    paddingBottom: 34,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: { fontSize: 20, fontWeight: '700', color: Colors.text },
  closeBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  closeBtnText: { fontSize: 16, color: Colors.textMuted },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  hint: { fontSize: 12, color: Colors.textDisabled, marginTop: -6, marginBottom: 10 },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    fontSize: 16,
    color: Colors.text,
    marginBottom: 24,
  },
  muscleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  muscleTag: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  muscleTagText: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  deleteBtn: {
    padding: 14,
    alignItems: 'center',
    marginBottom: 8,
  },
  deleteBtnText: {
    fontSize: 14,
    color: Colors.focus,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  saveBtnDisabled: { backgroundColor: Colors.border },
  saveBtnText: { fontSize: 16, fontWeight: '700', color: Colors.white },
});
