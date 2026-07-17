import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '../../constants/Colors';
import { Medicine, MedicineLog } from '../../types';

interface Props {
  medicine: Medicine;
  log?: MedicineLog;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function MedicineCard({ medicine, log, onToggle, onEdit, onDelete }: Props) {
  const taken = log?.taken ?? false;

  const formatDisplayTime = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 || 12;
    return `${displayH}:${String(m).padStart(2, '0')} ${period}`;
  };

  return (
    <View style={[styles.card, taken && styles.cardTaken]}>
      <TouchableOpacity style={styles.checkArea} onPress={onToggle} activeOpacity={0.7}>
        <View style={[styles.checkbox, taken && styles.checkboxChecked]}>
          {taken && <Text style={styles.checkmark}>✓</Text>}
        </View>
      </TouchableOpacity>

      <View style={styles.info}>
        <Text style={[styles.name, taken && styles.nameTaken]}>{medicine.name}</Text>
        <Text style={styles.dose}>
          {medicine.dose} {medicine.unit}
        </Text>
        {medicine.reminderTimes.length > 0 && (
          <View style={styles.timesRow}>
            {medicine.reminderTimes.map(t => (
              <View key={t} style={styles.timeTag}>
                <Text style={styles.timeTagText}>{formatDisplayTime(t)}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={onEdit}>
          <Text style={styles.actionIcon}>✎</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={onDelete}>
          <Text style={[styles.actionIcon, { color: Colors.error }]}>✕</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTaken: {
    borderColor: Colors.medicine + '50',
    backgroundColor: Colors.medicine + '08',
  },
  checkArea: {
    marginRight: 14,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.medicine,
    borderColor: Colors.medicine,
  },
  checkmark: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 2,
  },
  nameTaken: {
    color: Colors.textMuted,
  },
  dose: {
    fontSize: 13,
    color: Colors.textMuted,
    marginBottom: 6,
  },
  timesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  timeTag: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  timeTagText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    gap: 4,
    marginLeft: 8,
  },
  actionBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: Colors.surfaceElevated,
  },
  actionIcon: {
    fontSize: 14,
    color: Colors.textMuted,
  },
});
