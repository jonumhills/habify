import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView,
  TouchableOpacity, Alert, RefreshControl,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Colors } from '../../constants/Colors';
import { MedicineCard } from '../../components/medicine/MedicineCard';
import { AddMedicineModal } from '../../components/medicine/AddMedicineModal';
import { HistoryCalendar } from '../../components/shared/HistoryCalendar';
import { medicineDb as medicineStorage, medicineLogDb as medicineLogStorage } from '../../utils/db';
import {
  requestNotificationPermissions, scheduleMedicineReminders, cancelMedicineReminders,
} from '../../utils/notifications';
import { getToday } from '../../utils/dateUtils';
import { Medicine, MedicineLog } from '../../types';

const TIME_SECTIONS = [
  { key: 'Morning', label: 'Morning', emoji: '🌅', range: '12 AM – 12 PM' },
  { key: 'Afternoon', label: 'Afternoon', emoji: '☀️', range: '12 PM – 5 PM' },
  { key: 'Evening', label: 'Evening', emoji: '🌇', range: '5 PM – 9 PM' },
  { key: 'Night', label: 'Night', emoji: '🌙', range: '9 PM+' },
  { key: 'Anytime', label: 'Anytime', emoji: '💊', range: 'No reminder set' },
] as const;

function getMedicineSection(med: Medicine): string {
  if (!med.reminderTimes.length) return 'Anytime';
  const earliest = [...med.reminderTimes].sort()[0];
  const h = parseInt(earliest.split(':')[0], 10);
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  if (h < 21) return 'Evening';
  return 'Night';
}

export default function MedicineScreen() {
  const today = getToday();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [allLogs, setAllLogs] = useState<MedicineLog[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedDate, setSelectedDate] = useState(today);

  const isViewingPast = selectedDate !== today;

  const loadData = useCallback(async () => {
    const [meds, logs] = await Promise.all([
      medicineStorage.getAll(),
      medicineLogStorage.getAll(),
    ]);
    setMedicines(meds);
    setAllLogs(logs);
  }, []);

  useFocusEffect(useCallback(() => {
    loadData();
    requestNotificationPermissions();
  }, [loadData]));

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const logsForDate = allLogs.filter(l => l.date === selectedDate);
  const logMap: Record<string, MedicineLog> = {};
  logsForDate.forEach(l => { logMap[l.medicineId] = l; });

  // dates that have any log entry
  const activeDates = new Set(allLogs.map(l => l.date));

  const handleToggleTaken = async (medicine: Medicine) => {
    const existing = logMap[medicine.id];
    const newLog: MedicineLog = {
      id: existing?.id ?? `${selectedDate}_${medicine.id}`,
      medicineId: medicine.id,
      date: selectedDate,
      taken: !(existing?.taken ?? false),
      takenAt: Date.now(),
    };
    await medicineLogStorage.save(newLog);
    setAllLogs(prev => {
      const idx = prev.findIndex(l => l.medicineId === medicine.id && l.date === selectedDate);
      return idx >= 0
        ? prev.map((l, i) => i === idx ? newLog : l)
        : [...prev, newLog];
    });
  };

  const handleAddMedicine = async (data: Omit<Medicine, 'id' | 'createdAt' | 'notificationIds'>) => {
    const hasPermission = await requestNotificationPermissions();
    const id = Date.now().toString();
    let notificationIds: string[] = [];
    if (hasPermission && data.reminderTimes.length > 0) {
      const tempMed: Medicine = { ...data, id, createdAt: Date.now(), notificationIds: [] };
      notificationIds = await scheduleMedicineReminders(tempMed);
    }
    const medicine: Medicine = { ...data, id, createdAt: Date.now(), notificationIds };
    await medicineStorage.save(medicine);
    await loadData();
    setShowAdd(false);
  };

  const handleEditMedicine = async (data: Omit<Medicine, 'id' | 'createdAt' | 'notificationIds'>) => {
    if (!editingMedicine) return;
    if (editingMedicine.notificationIds.length > 0) {
      await cancelMedicineReminders(editingMedicine.notificationIds);
    }
    let notificationIds: string[] = [];
    const hasPermission = await requestNotificationPermissions();
    if (hasPermission && data.reminderTimes.length > 0) {
      const tempMed: Medicine = {
        ...data, id: editingMedicine.id,
        createdAt: editingMedicine.createdAt, notificationIds: [],
      };
      notificationIds = await scheduleMedicineReminders(tempMed);
    }
    await medicineStorage.save({
      ...data, id: editingMedicine.id,
      createdAt: editingMedicine.createdAt, notificationIds,
    });
    await loadData();
    setEditingMedicine(null);
  };

  const handleDelete = (medicine: Medicine) => {
    Alert.alert('Delete Medicine', `Remove ${medicine.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          if (medicine.notificationIds.length > 0) await cancelMedicineReminders(medicine.notificationIds);
          await medicineStorage.delete(medicine.id);
          await loadData();
        },
      },
    ]);
  };

  const taken = medicines.filter(m => logMap[m.id]?.taken).length;

  const dateLabel = isViewingPast
    ? new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Today';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.medicine} />}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Medicine</Text>
            <Text style={styles.subtitle}>Track your daily doses</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.iconBtn, showCalendar && styles.iconBtnActive]}
              onPress={() => { setShowCalendar(v => !v); if (showCalendar) setSelectedDate(today); }}
            >
              <Text style={styles.iconBtnText}>📅</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.addBtn} onPress={() => setShowAdd(true)}>
              <Text style={styles.addBtnText}>+ Add</Text>
            </TouchableOpacity>
          </View>
        </View>

        {showCalendar && (
          <HistoryCalendar
            activeDates={activeDates}
            accentColor={Colors.medicine}
            onSelectDate={setSelectedDate}
            selectedDate={selectedDate}
            today={today}
          />
        )}

        {isViewingPast && (
          <View style={[styles.pastBanner, { borderColor: Colors.medicine + '40', backgroundColor: Colors.medicine + '10' }]}>
            <Text style={[styles.pastBannerText, { color: Colors.medicine }]}>
              📅 Viewing {dateLabel} — tap to toggle taken/not taken
            </Text>
            <TouchableOpacity onPress={() => setSelectedDate(today)}>
              <Text style={[styles.pastBannerBack, { color: Colors.medicine }]}>Back to today</Text>
            </TouchableOpacity>
          </View>
        )}

        {medicines.length > 0 && (
          <View style={styles.summaryCard}>
            <View style={styles.summaryLeft}>
              <Text style={styles.summaryValue}>{taken}/{medicines.length}</Text>
              <Text style={styles.summaryLabel}>taken {isViewingPast ? dateLabel : 'today'}</Text>
            </View>
            <View style={styles.summaryTrack}>
              <View
                style={[
                  styles.summaryFill,
                  { width: medicines.length > 0 ? `${(taken / medicines.length) * 100}%` as any : '0%' },
                ]}
              />
            </View>
          </View>
        )}

        <Text style={styles.sectionTitle}>
          {isViewingPast ? `Medicines — ${dateLabel}` : "Today's Medicines"}
        </Text>

        {medicines.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>💊</Text>
            <Text style={styles.emptyTitle}>No medicines yet</Text>
            <Text style={styles.emptySubtitle}>Tap "+ Add" to add your first medicine.</Text>
          </View>
        ) : (
          TIME_SECTIONS.map(section => {
            const group = medicines.filter(m => getMedicineSection(m) === section.key);
            if (group.length === 0) return null;
            const groupTaken = group.filter(m => logMap[m.id]?.taken).length;
            return (
              <View key={section.key} style={styles.sectionGroup}>
                <View style={styles.sectionGroupHeader}>
                  <Text style={styles.sectionGroupEmoji}>{section.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sectionGroupLabel}>{section.label}</Text>
                    <Text style={styles.sectionGroupRange}>{section.range}</Text>
                  </View>
                  <Text style={styles.sectionGroupCount}>{groupTaken}/{group.length}</Text>
                </View>
                {group.map(medicine => (
                  <MedicineCard
                    key={medicine.id}
                    medicine={medicine}
                    log={logMap[medicine.id]}
                    onToggle={() => handleToggleTaken(medicine)}
                    onEdit={() => setEditingMedicine(medicine)}
                    onDelete={() => handleDelete(medicine)}
                  />
                ))}
              </View>
            );
          })
        )}
      </ScrollView>

      <AddMedicineModal visible={showAdd} onSave={handleAddMedicine} onClose={() => setShowAdd(false)} />
      {editingMedicine && (
        <AddMedicineModal
          visible={true}
          existing={editingMedicine}
          onSave={handleEditMedicine}
          onClose={() => setEditingMedicine(null)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 },
  title: { fontSize: 28, fontWeight: '800', color: Colors.text, marginBottom: 2 },
  subtitle: { fontSize: 15, color: Colors.textMuted },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
  },
  iconBtnActive: { backgroundColor: Colors.medicine + '20', borderColor: Colors.medicine },
  iconBtnText: { fontSize: 18 },
  addBtn: {
    backgroundColor: Colors.medicine + '20', paddingHorizontal: 18,
    paddingVertical: 10, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.medicine,
  },
  addBtnText: { fontSize: 14, fontWeight: '700', color: Colors.medicine },
  pastBanner: {
    padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 16,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  pastBannerText: { fontSize: 13, fontWeight: '500', flex: 1 },
  pastBannerBack: { fontSize: 13, fontWeight: '700', marginLeft: 8 },
  summaryCard: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 20,
    marginBottom: 24, borderWidth: 1, borderColor: Colors.border,
    flexDirection: 'row', alignItems: 'center', gap: 16,
  },
  summaryLeft: { minWidth: 60 },
  summaryValue: { fontSize: 26, fontWeight: '800', color: Colors.medicine },
  summaryLabel: { fontSize: 12, color: Colors.textMuted },
  summaryTrack: { flex: 1, height: 8, backgroundColor: Colors.border, borderRadius: 4, overflow: 'hidden' },
  summaryFill: { height: '100%', backgroundColor: Colors.medicine, borderRadius: 4 },
  sectionTitle: {
    fontSize: 13, fontWeight: '700', color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16,
  },
  emptyState: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', lineHeight: 22 },

  // Time-of-day sections
  sectionGroup: { marginBottom: 8 },
  sectionGroupHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 4, paddingVertical: 10, marginBottom: 4,
  },
  sectionGroupEmoji: { fontSize: 20 },
  sectionGroupLabel: { fontSize: 13, fontWeight: '700', color: Colors.text },
  sectionGroupRange: { fontSize: 11, color: Colors.textDisabled, marginTop: 1 },
  sectionGroupCount: { fontSize: 13, fontWeight: '700', color: Colors.medicine },
});
