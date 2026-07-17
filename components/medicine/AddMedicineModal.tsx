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
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Colors } from '../../constants/Colors';
import { Medicine } from '../../types';

interface Props {
  visible: boolean;
  existing?: Medicine;
  onSave: (medicine: Omit<Medicine, 'id' | 'createdAt' | 'notificationIds'>) => void;
  onClose: () => void;
}

const UNITS = ['tablet', 'mg', 'ml', 'capsule', 'drop', 'injection'];

export function AddMedicineModal({ visible, existing, onSave, onClose }: Props) {
  const [name, setName] = useState(existing?.name ?? '');
  const [dose, setDose] = useState(existing?.dose ?? '');
  const [unit, setUnit] = useState(existing?.unit ?? 'tablet');
  const [reminderTimes, setReminderTimes] = useState<string[]>(
    existing?.reminderTimes ?? []
  );
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [pickerTime, setPickerTime] = useState(new Date());

  const handleAddTime = () => {
    if (Platform.OS === 'ios') {
      setShowTimePicker(true);
    } else {
      setShowTimePicker(true);
    }
  };

  const handleTimeChange = (_: any, date?: Date) => {
    if (Platform.OS === 'android') setShowTimePicker(false);
    if (date) {
      setPickerTime(date);
      if (Platform.OS === 'android') {
        addTimeFromDate(date);
      }
    }
  };

  const addTimeFromDate = (date: Date) => {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    const timeStr = `${h}:${m}`;
    if (!reminderTimes.includes(timeStr)) {
      setReminderTimes(prev => [...prev, timeStr].sort());
    }
  };

  const confirmIOSTime = () => {
    addTimeFromDate(pickerTime);
    setShowTimePicker(false);
  };

  const removeTime = (time: string) => {
    setReminderTimes(prev => prev.filter(t => t !== time));
  };

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a medicine name.');
      return;
    }
    if (!dose.trim()) {
      Alert.alert('Error', 'Please enter the dose.');
      return;
    }
    onSave({ name: name.trim(), dose: dose.trim(), unit, reminderTimes });
    resetForm();
  };

  const resetForm = () => {
    if (!existing) {
      setName('');
      setDose('');
      setUnit('tablet');
      setReminderTimes([]);
    }
  };

  const formatDisplayTime = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 || 12;
    return `${displayH}:${String(m).padStart(2, '0')} ${period}`;
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {existing ? 'Edit Medicine' : 'Add Medicine'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeBtn}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Medicine Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Vitamin D3"
              placeholderTextColor={Colors.textDisabled}
              autoCapitalize="words"
            />

            <Text style={styles.label}>Dose</Text>
            <TextInput
              style={styles.input}
              value={dose}
              onChangeText={setDose}
              placeholder="e.g. 1000"
              placeholderTextColor={Colors.textDisabled}
              keyboardType="default"
            />

            <Text style={styles.label}>Unit</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.unitRow}
              contentContainerStyle={{ gap: 8 }}
            >
              {UNITS.map(u => (
                <TouchableOpacity
                  key={u}
                  style={[styles.unitBtn, unit === u && styles.unitBtnSelected]}
                  onPress={() => setUnit(u)}
                >
                  <Text style={[styles.unitText, unit === u && styles.unitTextSelected]}>
                    {u}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.reminderHeader}>
              <Text style={styles.label}>Reminder Times</Text>
              <TouchableOpacity onPress={handleAddTime} style={styles.addTimeBtn}>
                <Text style={styles.addTimeBtnText}>+ Add Time</Text>
              </TouchableOpacity>
            </View>

            {reminderTimes.length === 0 && (
              <Text style={styles.noTimesText}>No reminders set. Tap to add.</Text>
            )}

            {reminderTimes.map(time => (
              <View key={time} style={styles.timeChip}>
                <Text style={styles.timeChipText}>{formatDisplayTime(time)}</Text>
                <TouchableOpacity onPress={() => removeTime(time)}>
                  <Text style={styles.removeTime}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}

            {showTimePicker && (
              <>
                <DateTimePicker
                  value={pickerTime}
                  mode="time"
                  is24Hour={false}
                  onChange={handleTimeChange}
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  themeVariant="dark"
                />
                {Platform.OS === 'ios' && (
                  <TouchableOpacity style={styles.confirmTime} onPress={confirmIOSTime}>
                    <Text style={styles.confirmTimeText}>Add This Time</Text>
                  </TouchableOpacity>
                )}
              </>
            )}

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>
                {existing ? 'Save Changes' : 'Add Medicine'}
              </Text>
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
    maxHeight: '90%',
    paddingBottom: 48,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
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
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  input: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: Colors.text,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  unitRow: {
    marginBottom: 20,
  },
  unitBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  unitBtnSelected: {
    backgroundColor: Colors.medicine + '25',
    borderColor: Colors.medicine,
  },
  unitText: {
    fontSize: 14,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  unitTextSelected: {
    color: Colors.medicine,
    fontWeight: '600',
  },
  reminderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  addTimeBtn: {
    backgroundColor: Colors.medicine + '20',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  addTimeBtnText: {
    fontSize: 13,
    color: Colors.medicine,
    fontWeight: '600',
  },
  noTimesText: {
    fontSize: 14,
    color: Colors.textDisabled,
    marginBottom: 16,
    textAlign: 'center',
    paddingVertical: 12,
  },
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  timeChipText: {
    fontSize: 16,
    color: Colors.text,
    fontWeight: '500',
  },
  removeTime: {
    fontSize: 16,
    color: Colors.textMuted,
    padding: 4,
  },
  confirmTime: {
    backgroundColor: Colors.medicine,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  confirmTimeText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: Colors.medicine,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  saveBtnText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
