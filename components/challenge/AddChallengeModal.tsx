import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { Challenge, ChallengeScheduleType } from '../../types';
import { INTERVAL_OPTIONS } from '../../constants/exercises';

const TEMPLATES: Array<{
  name: string; emoji: string; color: string;
  scheduleType: ChallengeScheduleType; intervalMinutes?: number;
  startHour?: number; endHour?: number; times?: string[];
  desc: string;
}> = [
  { name: 'Drink Water', emoji: '💧', color: '#38BDF8', scheduleType: 'interval', intervalMinutes: 60, startHour: 8, endHour: 20, desc: 'Every hour, 8 AM – 8 PM' },
  { name: 'Stretch', emoji: '🤸', color: '#51CF66', scheduleType: 'interval', intervalMinutes: 90, startHour: 9, endHour: 18, desc: 'Every 90 min, 9 AM – 6 PM' },
  { name: 'Deep Breaths', emoji: '💨', color: '#7B68EE', scheduleType: 'times', times: ['08:00', '13:00', '18:00'], desc: '3× a day — morning, noon, evening' },
  { name: 'Posture Check', emoji: '🧍', color: '#FF8C42', scheduleType: 'interval', intervalMinutes: 45, startHour: 9, endHour: 17, desc: 'Every 45 min at your desk' },
  { name: 'Journal', emoji: '✍️', color: '#FFD43B', scheduleType: 'times', times: ['08:00', '21:00'], desc: 'Morning intention + evening reflection' },
];

interface Props {
  visible: boolean;
  editing?: Challenge | null;
  onSave: (challenge: Challenge) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

const EMOJI_OPTIONS = [
  '💧', '🏃', '🧘', '💪', '📚', '🌱', '🥗', '😴',
  '🧠', '✍️', '🎯', '💡', '🚶', '🍎', '☕', '💨',
  '🧹', '📝', '🎵', '🌞', '🏊', '🚴', '🤸', '💻',
];

const COLOR_OPTIONS = [
  '#38BDF8', '#7B68EE', '#51CF66', '#FFD43B',
  '#FF6B6B', '#F783AC', '#FF8C42', '#CC5DE8',
  '#20C997', '#74C0FC', '#FFA94D', '#A9E34B',
];

const HOUR_OPTIONS = Array.from({ length: 20 }, (_, i) => i + 4);

function fmtHour(h: number): string {
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
}

const TIME_SLOTS: string[] = [];
for (let h = 5; h <= 23; h++) {
  TIME_SLOTS.push(`${String(h).padStart(2, '0')}:00`);
  if (h < 23) TIME_SLOTS.push(`${String(h).padStart(2, '0')}:30`);
}

function fmtSlot(slot: string): string {
  const [h, m] = slot.split(':').map(Number);
  const suffix = h < 12 ? 'am' : 'pm';
  const hour = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return m === 0 ? `${hour}${suffix}` : `${hour}:${String(m).padStart(2, '0')}${suffix}`;
}

const SCHEDULE_TYPES: { type: ChallengeScheduleType; label: string; desc: string }[] = [
  { type: 'interval', label: 'Interval', desc: 'Every X hours' },
  { type: 'times',    label: 'Set Times', desc: 'Specific times' },
  { type: 'daily',    label: 'Once Daily', desc: 'Once a day' },
];

export function AddChallengeModal({ visible, editing, onSave, onDelete, onClose }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(EMOJI_OPTIONS[0]);
  const [color, setColor] = useState(COLOR_OPTIONS[0]);
  const [scheduleType, setScheduleType] = useState<ChallengeScheduleType>('interval');
  const [enabled, setEnabled] = useState(true);
  const [intervalMins, setIntervalMins] = useState(60);
  const [startHour, setStartHour] = useState(9);
  const [endHour, setEndHour] = useState(18);
  const [selectedTimes, setSelectedTimes] = useState<string[]>([]);

  useEffect(() => {
    if (visible) {
      if (editing) {
        setStep(2);
        setName(editing.name);
        setEmoji(editing.emoji);
        setColor(editing.color);
        setScheduleType(editing.scheduleType);
        setEnabled(editing.enabled);
        setIntervalMins(editing.intervalMinutes ?? 60);
        setStartHour(editing.startHour ?? 9);
        setEndHour(editing.endHour ?? 18);
        setSelectedTimes(editing.times ?? []);
      } else {
        setStep(1);
        setName('');
        setEmoji(EMOJI_OPTIONS[0]);
        setColor(COLOR_OPTIONS[0]);
        setScheduleType('interval');
        setEnabled(true);
        setIntervalMins(60);
        setStartHour(9);
        setEndHour(18);
        setSelectedTimes([]);
      }
    }
  }, [visible, editing]);

  const applyTemplate = (t: typeof TEMPLATES[0]) => {
    setName(t.name);
    setEmoji(t.emoji);
    setColor(t.color);
    setScheduleType(t.scheduleType);
    if (t.scheduleType === 'interval') {
      setIntervalMins(t.intervalMinutes ?? 60);
      setStartHour(t.startHour ?? 9);
      setEndHour(t.endHour ?? 18);
    } else {
      setSelectedTimes(t.times ?? []);
    }
  };

  const toggleTime = (slot: string) => {
    setSelectedTimes(prev =>
      prev.includes(slot) ? prev.filter(t => t !== slot) : [...prev, slot]
    );
  };

  const slotPreview = () => {
    if (scheduleType === 'interval') {
      return Math.max(0, Math.floor(((endHour - startHour) * 60) / intervalMins));
    }
    return selectedTimes.length;
  };

  const isValid = name.trim().length > 0 && (
    scheduleType === 'interval' ? endHour > startHour : selectedTimes.length > 0
  );

  const handleSave = () => {
    if (!isValid) return;
    const challenge: Challenge = {
      id: editing?.id ?? `challenge_${Date.now()}`,
      name: name.trim(),
      emoji,
      color,
      scheduleType,
      enabled,
      notificationIds: editing?.notificationIds ?? [],
      createdAt: editing?.createdAt ?? Date.now(),
      ...(scheduleType === 'interval'
        ? { intervalMinutes: intervalMins, startHour, endHour }
        : { times: selectedTimes.sort() }),
    };
    onSave(challenge);
  };

  const handleClose = () => {
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />

          {/* ══════════ STEP 1: Template Picker ══════════ */}
          {step === 1 && (
            <>
              <View style={styles.header}>
                <Text style={styles.title}>New Challenge</Text>
                <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.stepSubtitle}>Pick a template or start from scratch</Text>

              <ScrollView showsVerticalScrollIndicator={false}>
                {TEMPLATES.map(t => (
                  <TouchableOpacity
                    key={t.name}
                    style={[styles.templateCard, { borderColor: t.color + '50', backgroundColor: t.color + '10' }]}
                    onPress={() => { applyTemplate(t); setStep(2); }}
                    activeOpacity={0.75}
                  >
                    <View style={[styles.templateCardIcon, { backgroundColor: t.color + '25' }]}>
                      <Text style={styles.templateCardEmoji}>{t.emoji}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.templateCardName, { color: t.color }]}>{t.name}</Text>
                      <Text style={styles.templateCardDesc}>{t.desc}</Text>
                    </View>
                    <Text style={[styles.templateCardArrow, { color: t.color }]}>›</Text>
                  </TouchableOpacity>
                ))}

                <TouchableOpacity
                  style={styles.scratchBtn}
                  onPress={() => setStep(2)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.scratchBtnText}>Start from scratch</Text>
                  <Text style={styles.scratchBtnArrow}>→</Text>
                </TouchableOpacity>

                <View style={{ height: 20 }} />
              </ScrollView>
            </>
          )}

          {/* ══════════ STEP 2: Configure Form ══════════ */}
          {step === 2 && (
            <>
              <View style={styles.header}>
                {!editing ? (
                  <TouchableOpacity onPress={() => setStep(1)} style={styles.backBtn}>
                    <Text style={styles.backBtnText}>‹ Templates</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.title}>Edit Challenge</Text>
                )}
                <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>
              {!editing && <Text style={styles.formStepLabel}>Configure your challenge</Text>}

              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

                {/* Preview card */}
                <View style={[styles.preview, { backgroundColor: color + '15', borderColor: color + '40' }]}>
                  <View style={[styles.previewEmoji, { backgroundColor: color + '25' }]}>
                    <Text style={styles.previewEmojiText}>{emoji}</Text>
                  </View>
                  <View style={styles.previewInfo}>
                    <Text style={[styles.previewName, { color }]}>{name || 'Challenge Name'}</Text>
                    <Text style={styles.previewSub}>
                      {slotPreview()} reminder{slotPreview() !== 1 ? 's' : ''}/day
                    </Text>
                  </View>
                  <Switch
                    value={enabled}
                    onValueChange={setEnabled}
                    trackColor={{ false: Colors.border, true: color + '80' }}
                    thumbColor={enabled ? color : Colors.textDisabled}
                  />
                </View>

                {/* Name */}
                <Text style={styles.label}>Name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Drink Water, Deep Breaths..."
                  placeholderTextColor={Colors.textDisabled}
                  autoCapitalize="words"
                  maxLength={32}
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

                {/* Schedule type */}
                <Text style={styles.label}>Schedule</Text>
                <View style={styles.scheduleRow}>
                  {SCHEDULE_TYPES.map(s => (
                    <TouchableOpacity
                      key={s.type}
                      style={[
                        styles.scheduleBtn,
                        scheduleType === s.type && { backgroundColor: color + '20', borderColor: color },
                      ]}
                      onPress={() => setScheduleType(s.type)}
                    >
                      <Text style={[styles.scheduleBtnLabel, scheduleType === s.type && { color }]}>
                        {s.label}
                      </Text>
                      <Text style={styles.scheduleBtnDesc}>{s.desc}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Interval config */}
                {scheduleType === 'interval' && (
                  <View style={styles.configBox}>
                    <Text style={styles.configLabel}>Every</Text>
                    <View style={styles.optionRow}>
                      {INTERVAL_OPTIONS.map(opt => (
                        <TouchableOpacity
                          key={opt.value}
                          style={[
                            styles.optionBtn,
                            intervalMins === opt.value && { backgroundColor: color + '20', borderColor: color },
                          ]}
                          onPress={() => setIntervalMins(opt.value)}
                        >
                          <Text style={[styles.optionText, intervalMins === opt.value && { color }]}>
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <Text style={[styles.configLabel, { marginTop: 16 }]}>Between</Text>
                    <View style={styles.timeWindowRow}>
                      <View style={styles.timeWindowCol}>
                        <Text style={styles.timeWindowHint}>Start</Text>
                        <ScrollView style={styles.hourScroll} showsVerticalScrollIndicator={false} nestedScrollEnabled>
                          {HOUR_OPTIONS.map(h => (
                            <TouchableOpacity
                              key={h}
                              style={[styles.hourBtn, startHour === h && { backgroundColor: color + '20' }]}
                              onPress={() => { if (h < endHour) setStartHour(h); }}
                            >
                              <Text style={[styles.hourText, startHour === h && { color, fontWeight: '700' }]}>
                                {fmtHour(h)}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>
                      <Text style={styles.windowArrow}>→</Text>
                      <View style={styles.timeWindowCol}>
                        <Text style={styles.timeWindowHint}>End</Text>
                        <ScrollView style={styles.hourScroll} showsVerticalScrollIndicator={false} nestedScrollEnabled>
                          {HOUR_OPTIONS.map(h => (
                            <TouchableOpacity
                              key={h}
                              style={[styles.hourBtn, endHour === h && { backgroundColor: color + '20' }]}
                              onPress={() => { if (h > startHour) setEndHour(h); }}
                            >
                              <Text style={[styles.hourText, endHour === h && { color, fontWeight: '700' }]}>
                                {fmtHour(h)}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>
                    </View>

                    {endHour > startHour && (
                      <Text style={[styles.previewPill, { color, backgroundColor: color + '15' }]}>
                        {slotPreview()} reminders — {fmtHour(startHour)} to {fmtHour(endHour)}, every{' '}
                        {INTERVAL_OPTIONS.find(o => o.value === intervalMins)?.label}
                      </Text>
                    )}
                  </View>
                )}

                {/* Set Times / Daily config */}
                {(scheduleType === 'times' || scheduleType === 'daily') && (
                  <View style={styles.configBox}>
                    <Text style={styles.configLabel}>
                      {scheduleType === 'daily' ? 'Pick a time' : 'Pick times (tap to toggle)'}
                    </Text>
                    <View style={styles.timeGrid}>
                      {TIME_SLOTS.map(slot => {
                        const isSelected = selectedTimes.includes(slot);
                        return (
                          <TouchableOpacity
                            key={slot}
                            style={[
                              styles.timeChip,
                              isSelected
                                ? { backgroundColor: color, borderColor: color }
                                : { backgroundColor: Colors.background, borderColor: Colors.border },
                            ]}
                            onPress={() => {
                              if (scheduleType === 'daily') {
                                setSelectedTimes(isSelected ? [] : [slot]);
                              } else {
                                toggleTime(slot);
                              }
                            }}
                          >
                            <Text style={[styles.timeChipText, isSelected && styles.timeChipTextSelected]}>
                              {fmtSlot(slot)}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Delete */}
                {editing && onDelete && (
                  <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete(editing.id)}>
                    <Text style={styles.deleteBtnText}>Delete Challenge</Text>
                  </TouchableOpacity>
                )}

                <View style={{ height: 20 }} />
              </ScrollView>

              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: isValid ? color : Colors.border }]}
                onPress={handleSave}
                disabled={!isValid}
              >
                <Text style={styles.saveBtnText}>{editing ? 'Update' : 'Create Challenge'}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingHorizontal: 20,
    maxHeight: '92%',
    paddingBottom: 34,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 16,
  },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 4,
  },
  title: { fontSize: 20, fontWeight: '700', color: Colors.text },
  closeBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  closeBtnText: { fontSize: 16, color: Colors.textMuted },

  // Step 1
  stepSubtitle: { fontSize: 14, color: Colors.textMuted, marginBottom: 20, marginTop: 4 },

  templateCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderRadius: 18, borderWidth: 1.5, padding: 16, marginBottom: 10,
  },
  templateCardIcon: {
    width: 52, height: 52, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  templateCardEmoji: { fontSize: 26 },
  templateCardName: { fontSize: 17, fontWeight: '700', marginBottom: 3 },
  templateCardDesc: { fontSize: 13, color: Colors.textMuted },
  templateCardArrow: { fontSize: 28, fontWeight: '700' },

  scratchBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderRadius: 18, borderWidth: 1.5, borderColor: Colors.border,
    borderStyle: 'dashed', padding: 18, marginTop: 6,
  },
  scratchBtnText: { fontSize: 15, fontWeight: '600', color: Colors.textMuted },
  scratchBtnArrow: { fontSize: 15, color: Colors.textMuted },

  // Step 2
  formStepLabel: { fontSize: 14, color: Colors.textMuted, marginBottom: 16, marginTop: 4 },
  backBtn: { padding: 4 },
  backBtnText: { fontSize: 16, fontWeight: '600', color: Colors.primary },

  preview: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 16, padding: 14, marginBottom: 24,
    borderWidth: 1, gap: 12,
  },
  previewEmoji: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
  },
  previewEmojiText: { fontSize: 24 },
  previewInfo: { flex: 1 },
  previewName: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  previewSub: { fontSize: 12, color: Colors.textMuted },
  label: {
    fontSize: 12, fontWeight: '700', color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10,
  },
  input: {
    backgroundColor: Colors.surfaceElevated, borderRadius: 12,
    borderWidth: 1, borderColor: Colors.border,
    padding: 14, fontSize: 15, color: Colors.text, marginBottom: 20,
  },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  emojiBtn: {
    width: 44, height: 44, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  emojiBtnText: { fontSize: 22 },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  colorBtn: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  colorBtnSelected: { borderWidth: 3, borderColor: Colors.white },
  colorCheck: { color: Colors.white, fontSize: 14, fontWeight: '800' },
  scheduleRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  scheduleBtn: {
    flex: 1, padding: 10, borderRadius: 12,
    borderWidth: 1.5, borderColor: Colors.border,
    backgroundColor: Colors.background, alignItems: 'center',
  },
  scheduleBtnLabel: {
    fontSize: 13, fontWeight: '700', color: Colors.textMuted, marginBottom: 2,
  },
  scheduleBtnDesc: { fontSize: 10, color: Colors.textDisabled, textAlign: 'center' },
  configBox: {
    backgroundColor: Colors.background, borderRadius: 14,
    padding: 14, marginBottom: 20,
    borderWidth: 1, borderColor: Colors.border,
  },
  configLabel: {
    fontSize: 12, fontWeight: '700', color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 10,
  },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionBtn: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
  },
  optionText: { fontSize: 13, color: Colors.textMuted, fontWeight: '600' },
  timeWindowRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  timeWindowCol: { flex: 1 },
  timeWindowHint: {
    fontSize: 11, color: Colors.textDisabled, textAlign: 'center', marginBottom: 6,
  },
  hourScroll: { height: 120 },
  hourBtn: { paddingVertical: 7, paddingHorizontal: 8, borderRadius: 8, alignItems: 'center' },
  hourText: { fontSize: 12, color: Colors.textMuted },
  windowArrow: { fontSize: 18, color: Colors.textDisabled, paddingTop: 46 },
  previewPill: {
    fontSize: 12, fontWeight: '600', textAlign: 'center',
    padding: 8, borderRadius: 8, marginTop: 12,
  },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  timeChip: {
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 8, borderWidth: 1,
  },
  timeChipText: { fontSize: 12, fontWeight: '600', color: Colors.textMuted },
  timeChipTextSelected: { color: Colors.white },
  deleteBtn: { padding: 14, alignItems: 'center', marginBottom: 8 },
  deleteBtnText: { fontSize: 14, color: Colors.focus, fontWeight: '600' },
  saveBtn: {
    height: 54, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center', marginTop: 8,
  },
  saveBtnText: { fontSize: 16, fontWeight: '700', color: Colors.white },
});
