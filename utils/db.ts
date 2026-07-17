/**
 * Supabase data layer — mirrors storage.ts API so screens just swap the import.
 * All RLS policies filter by auth.uid() automatically; we pass user_id explicitly
 * on insert so Postgres CHECK constraints are satisfied.
 */
import { supabase } from './supabase';
import {
  PracticeScore, FocusSession, Medicine, MedicineLog,
  Exercise, ExerciseLog, ExerciseSettings, Challenge, ChallengeLog,
} from '../types';
import { PracticeDefinition } from '../constants/practices';

async function uid(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  return user.id;
}

// ─── Practice Scores ─────────────────────────────────────────────────────────

export const practiceDb = {
  getAll: async (): Promise<PracticeScore[]> => {
    const { data } = await supabase.from('practice_scores').select('*').order('timestamp');
    return (data ?? []).map(r => ({
      id: r.id, date: r.date, topic: r.topic,
      score: r.score, timestamp: r.timestamp,
    }));
  },
  save: async (score: PracticeScore): Promise<void> => {
    const userId = await uid();
    await supabase.from('practice_scores').upsert(
      { ...score, user_id: userId },
      { onConflict: 'user_id,date,topic' },
    );
  },
  getForDate: async (date: string): Promise<PracticeScore[]> => {
    const { data } = await supabase.from('practice_scores').select('*').eq('date', date);
    return (data ?? []).map(r => ({
      id: r.id, date: r.date, topic: r.topic,
      score: r.score, timestamp: r.timestamp,
    }));
  },
  delete: async (date: string, topic: string): Promise<void> => {
    await supabase.from('practice_scores').delete().eq('date', date).eq('topic', topic);
  },
};

// ─── Custom Practices ────────────────────────────────────────────────────────

export const customPracticeDb = {
  getAll: async (): Promise<PracticeDefinition[]> => {
    const { data } = await supabase.from('custom_practices').select('*').order('id');
    return (data ?? []).map(r => ({
      id: r.id, name: r.name, emoji: r.emoji,
      color: r.color, description: r.description,
    }));
  },
  save: async (practice: PracticeDefinition): Promise<void> => {
    const userId = await uid();
    await supabase.from('custom_practices').upsert({ ...practice, user_id: userId });
  },
  delete: async (id: string): Promise<void> => {
    await supabase.from('custom_practices').delete().eq('id', id);
  },
};

// ─── Focus Sessions ──────────────────────────────────────────────────────────

export const focusDb = {
  getAll: async (): Promise<FocusSession[]> => {
    const { data } = await supabase.from('focus_sessions').select('*').order('timestamp');
    return (data ?? []).map(r => ({
      id: r.id, date: r.date, duration: r.duration,
      targetDuration: r.target_duration, completed: r.completed, timestamp: r.timestamp,
    }));
  },
  save: async (session: FocusSession): Promise<void> => {
    const userId = await uid();
    await supabase.from('focus_sessions').upsert({
      id: session.id, user_id: userId, date: session.date,
      duration: session.duration, target_duration: session.targetDuration,
      completed: session.completed, timestamp: session.timestamp,
    });
  },
  getForDate: async (date: string): Promise<FocusSession[]> => {
    const { data } = await supabase.from('focus_sessions').select('*').eq('date', date).order('timestamp');
    return (data ?? []).map(r => ({
      id: r.id, date: r.date, duration: r.duration,
      targetDuration: r.target_duration, completed: r.completed, timestamp: r.timestamp,
    }));
  },
  delete: async (id: string): Promise<void> => {
    await supabase.from('focus_sessions').delete().eq('id', id);
  },
};

// ─── Medicines ────────────────────────────────────────────────────────────────

export const medicineDb = {
  getAll: async (): Promise<Medicine[]> => {
    const { data } = await supabase.from('medicines').select('*').order('created_at');
    return (data ?? []).map(r => ({
      id: r.id, name: r.name, dose: r.dose, unit: r.unit,
      reminderTimes: r.reminder_times ?? [],
      notificationIds: r.notification_ids ?? [],
      createdAt: r.created_at,
    }));
  },
  save: async (medicine: Medicine): Promise<void> => {
    const userId = await uid();
    await supabase.from('medicines').upsert({
      id: medicine.id, user_id: userId, name: medicine.name,
      dose: medicine.dose, unit: medicine.unit,
      reminder_times: medicine.reminderTimes,
      notification_ids: medicine.notificationIds,
      created_at: medicine.createdAt,
    });
  },
  delete: async (id: string): Promise<void> => {
    await supabase.from('medicines').delete().eq('id', id);
  },
};

// ─── Medicine Logs ────────────────────────────────────────────────────────────

export const medicineLogDb = {
  getAll: async (): Promise<MedicineLog[]> => {
    const { data } = await supabase.from('medicine_logs').select('*');
    return (data ?? []).map(r => ({
      id: r.id, medicineId: r.medicine_id, date: r.date,
      taken: r.taken, takenAt: r.taken_at,
    }));
  },
  save: async (log: MedicineLog): Promise<void> => {
    const userId = await uid();
    await supabase.from('medicine_logs').upsert({
      id: log.id, user_id: userId, medicine_id: log.medicineId,
      date: log.date, taken: log.taken, taken_at: log.takenAt,
    }, { onConflict: 'user_id,medicine_id,date' });
  },
  getForDate: async (date: string): Promise<MedicineLog[]> => {
    const { data } = await supabase.from('medicine_logs').select('*').eq('date', date);
    return (data ?? []).map(r => ({
      id: r.id, medicineId: r.medicine_id, date: r.date,
      taken: r.taken, takenAt: r.taken_at,
    }));
  },
};

// ─── Exercises ────────────────────────────────────────────────────────────────

export const exerciseDb = {
  getAll: async (): Promise<Exercise[]> => {
    const { data } = await supabase.from('exercises').select('*').order('created_at');
    return (data ?? []).map(r => ({
      id: r.id, name: r.name, muscles: r.muscles ?? [],
      isCustom: r.is_custom, createdAt: r.created_at,
    }));
  },
  save: async (exercise: Exercise): Promise<void> => {
    const userId = await uid();
    await supabase.from('exercises').upsert({
      id: exercise.id, user_id: userId, name: exercise.name,
      muscles: exercise.muscles, is_custom: exercise.isCustom,
      created_at: exercise.createdAt,
    });
  },
  delete: async (id: string): Promise<void> => {
    await supabase.from('exercises').delete().eq('id', id);
  },
  initDefaults: async (defaults: Exercise[]): Promise<void> => {
    const userId = await uid();
    const { data: existing } = await supabase.from('exercises').select('id').eq('is_custom', false);
    if (!existing || existing.length === 0) {
      await supabase.from('exercises').insert(
        defaults.map(e => ({
          id: e.id, user_id: userId, name: e.name,
          muscles: e.muscles, is_custom: false, created_at: e.createdAt,
        }))
      );
    }
  },
};

// ─── Exercise Logs ────────────────────────────────────────────────────────────

export const exerciseLogDb = {
  getAll: async (): Promise<ExerciseLog[]> => {
    const { data } = await supabase.from('exercise_logs').select('*');
    return (data ?? []).map(r => ({
      id: r.id, exerciseId: r.exercise_id, date: r.date,
      count: r.count, lastDoneAt: r.last_done_at,
    }));
  },
  save: async (log: ExerciseLog): Promise<void> => {
    const userId = await uid();
    await supabase.from('exercise_logs').upsert({
      id: log.id, user_id: userId, exercise_id: log.exerciseId,
      date: log.date, count: log.count, last_done_at: log.lastDoneAt,
    }, { onConflict: 'user_id,exercise_id,date' });
  },
  getForDate: async (date: string): Promise<ExerciseLog[]> => {
    const { data } = await supabase.from('exercise_logs').select('*').eq('date', date);
    return (data ?? []).map(r => ({
      id: r.id, exerciseId: r.exercise_id, date: r.date,
      count: r.count, lastDoneAt: r.last_done_at,
    }));
  },
};

// ─── Exercise Settings ────────────────────────────────────────────────────────

const DEFAULT_EXERCISE_SETTINGS: ExerciseSettings = {
  enabled: true, intervalMinutes: 60,
  startHour: 9, endHour: 18, notificationIds: [],
};

export const exerciseSettingsDb = {
  get: async (): Promise<ExerciseSettings> => {
    const userId = await uid();
    const { data } = await supabase.from('exercise_settings').select('*').eq('user_id', userId).single();
    if (!data) return DEFAULT_EXERCISE_SETTINGS;
    return {
      enabled: data.enabled,
      intervalMinutes: data.interval_minutes,
      startHour: data.start_hour,
      endHour: data.end_hour,
      notificationIds: data.notification_ids ?? [],
    };
  },
  save: async (settings: ExerciseSettings): Promise<void> => {
    const userId = await uid();
    await supabase.from('exercise_settings').upsert({
      user_id: userId, enabled: settings.enabled,
      interval_minutes: settings.intervalMinutes,
      start_hour: settings.startHour, end_hour: settings.endHour,
      notification_ids: settings.notificationIds,
    });
  },
};

// ─── Challenges ───────────────────────────────────────────────────────────────

export const challengeDb = {
  getAll: async (): Promise<Challenge[]> => {
    const { data } = await supabase.from('challenges').select('*').order('created_at');
    return (data ?? []).map(r => ({
      id: r.id, name: r.name, emoji: r.emoji, color: r.color,
      scheduleType: r.schedule_type, intervalMinutes: r.interval_minutes,
      startHour: r.start_hour, endHour: r.end_hour, times: r.times ?? [],
      enabled: r.enabled, notificationIds: r.notification_ids ?? [],
      createdAt: r.created_at,
    }));
  },
  save: async (challenge: Challenge): Promise<void> => {
    const userId = await uid();
    await supabase.from('challenges').upsert({
      id: challenge.id, user_id: userId, name: challenge.name,
      emoji: challenge.emoji, color: challenge.color,
      schedule_type: challenge.scheduleType,
      interval_minutes: challenge.intervalMinutes,
      start_hour: challenge.startHour, end_hour: challenge.endHour,
      times: challenge.times ?? [], enabled: challenge.enabled,
      notification_ids: challenge.notificationIds, created_at: challenge.createdAt,
    });
  },
  delete: async (id: string): Promise<void> => {
    await supabase.from('challenges').delete().eq('id', id);
  },
};

// ─── Challenge Logs ───────────────────────────────────────────────────────────

export const challengeLogDb = {
  getAll: async (): Promise<ChallengeLog[]> => {
    const { data } = await supabase.from('challenge_logs').select('*');
    return (data ?? []).map(r => ({
      id: r.id, challengeId: r.challenge_id, date: r.date,
      slot: r.slot, completed: r.completed, completedAt: r.completed_at,
    }));
  },
  save: async (log: ChallengeLog): Promise<void> => {
    const userId = await uid();
    await supabase.from('challenge_logs').upsert({
      id: log.id, user_id: userId, challenge_id: log.challengeId,
      date: log.date, slot: log.slot, completed: log.completed,
      completed_at: log.completedAt,
    });
  },
  getForDate: async (date: string): Promise<ChallengeLog[]> => {
    const { data } = await supabase.from('challenge_logs').select('*').eq('date', date);
    return (data ?? []).map(r => ({
      id: r.id, challengeId: r.challenge_id, date: r.date,
      slot: r.slot, completed: r.completed, completedAt: r.completed_at,
    }));
  },
};
