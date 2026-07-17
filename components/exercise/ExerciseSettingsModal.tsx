import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Switch,
  ScrollView,
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { INTERVAL_OPTIONS } from '../../constants/exercises';
import { ExerciseSettings } from '../../types';

interface Props {
  visible: boolean;
  settings: ExerciseSettings;
  onSave: (settings: ExerciseSettings) => void;
  onClose: () => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);

function fmtHour(h: number) {
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
}

export function ExerciseSettingsModal({ visible, settings, onSave, onClose }: Props) {
  const [enabled, setEnabled] = useState(settings.enabled);
  const [interval, setInterval] = useState(settings.intervalMinutes);
  const [startHour, setStartHour] = useState(settings.startHour);
  const [endHour, setEndHour] = useState(settings.endHour);

  useEffect(() => {
    if (visible) {
      setEnabled(settings.enabled);
      setInterval(settings.intervalMinutes);
      setStartHour(settings.startHour);
      setEndHour(settings.endHour);
    }
  }, [visible, settings]);

  const handleSave = () => {
    onSave({ ...settings, enabled, intervalMinutes: interval, startHour, endHour });
  };

  const slotCount = () => {
    if (!enabled) return 0;
    const totalMins = (endHour - startHour) * 60;
    return Math.max(0, Math.floor(totalMins / interval));
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Exercise Reminders</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Enable toggle */}
            <View style={styles.row}>
              <View>
                <Text style={styles.rowLabel}>Enable Reminders</Text>
                <Text style={styles.rowHint}>Get hourly nudges to exercise</Text>
              </View>
              <Switch
                value={enabled}
                onValueChange={setEnabled}
                trackColor={{ false: Colors.border, true: Colors.primary + '80' }}
                thumbColor={enabled ? Colors.primary : Colors.textDisabled}
              />
            </View>

            <View style={styles.divider} />

            {/* Interval */}
            <Text style={styles.sectionLabel}>Reminder Interval</Text>
            <View style={styles.optionRow}>
              {INTERVAL_OPTIONS.map(opt => (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.optionBtn, interval === opt.value && styles.optionBtnActive]}
                  onPress={() => setInterval(opt.value)}
                  disabled={!enabled}
                >
                  <Text style={[styles.optionText, interval === opt.value && styles.optionTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.divider} />

            {/* Time window */}
            <Text style={styles.sectionLabel}>Active Hours</Text>
            <View style={styles.timeRow}>
              <View style={styles.timePickerCol}>
                <Text style={styles.timePickerLabel}>From</Text>
                <ScrollView
                  style={styles.timeScroll}
                  showsVerticalScrollIndicator={false}
                  nestedScrollEnabled
                >
                  {HOURS.slice(0, 20).map(h => (
                    <TouchableOpacity
                      key={h}
                      style={[styles.timeOption, startHour === h && styles.timeOptionActive]}
                      onPress={() => { if (h < endHour) setStartHour(h); }}
                      disabled={!enabled}
                    >
                      <Text style={[styles.timeText, startHour === h && styles.timeTextActive]}>
                        {fmtHour(h)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.timeSep}>
                <Text style={styles.timeSepText}>→</Text>
              </View>

              <View style={styles.timePickerCol}>
                <Text style={styles.timePickerLabel}>To</Text>
                <ScrollView
                  style={styles.timeScroll}
                  showsVerticalScrollIndicator={false}
                  nestedScrollEnabled
                >
                  {HOURS.slice(1).map(h => (
                    <TouchableOpacity
                      key={h}
                      style={[styles.timeOption, endHour === h && styles.timeOptionActive]}
                      onPress={() => { if (h > startHour) setEndHour(h); }}
                      disabled={!enabled}
                    >
                      <Text style={[styles.timeText, endHour === h && styles.timeTextActive]}>
                        {fmtHour(h)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>

            {enabled && (
              <Text style={styles.summary}>
                {slotCount()} reminders/day — {fmtHour(startHour)} to {fmtHour(endHour)}, every {
                  INTERVAL_OPTIONS.find(o => o.value === interval)?.label
                }
              </Text>
            )}

            <View style={{ height: 20 }} />
          </ScrollView>

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.saveBtnText}>Save Settings</Text>
          </TouchableOpacity>
        </View>
      </View>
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
    maxHeight: '80%',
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
    marginBottom: 20,
  },
  title: { fontSize: 20, fontWeight: '700', color: Colors.text },
  closeBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  closeBtnText: { fontSize: 16, color: Colors.textMuted },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  rowLabel: { fontSize: 16, fontWeight: '600', color: Colors.text },
  rowHint: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 16 },
  sectionLabel: {
    fontSize: 13, fontWeight: '700', color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12,
  },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  optionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  optionBtnActive: {
    backgroundColor: Colors.primary + '20',
    borderColor: Colors.primary,
  },
  optionText: { fontSize: 14, color: Colors.textMuted, fontWeight: '600' },
  optionTextActive: { color: Colors.primary },
  timeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  timePickerCol: { flex: 1 },
  timePickerLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: 6,
  },
  timeScroll: { height: 140 },
  timeOption: {
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  timeOptionActive: { backgroundColor: Colors.primary + '20' },
  timeText: { fontSize: 13, color: Colors.textMuted },
  timeTextActive: { color: Colors.primary, fontWeight: '700' },
  timeSep: { justifyContent: 'center', paddingTop: 24 },
  timeSepText: { fontSize: 18, color: Colors.textDisabled },
  summary: {
    fontSize: 13,
    color: Colors.primary,
    textAlign: 'center',
    fontWeight: '600',
    backgroundColor: Colors.primary + '15',
    padding: 10,
    borderRadius: 10,
    marginTop: 4,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  saveBtnText: { fontSize: 16, fontWeight: '700', color: Colors.white },
});
