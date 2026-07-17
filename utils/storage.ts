import AsyncStorage from '@react-native-async-storage/async-storage';
import { PracticeScore, FocusSession, Medicine, MedicineLog, Exercise, ExerciseLog, ExerciseSettings, Challenge, ChallengeLog } from '../types';
import { PracticeDefinition } from '../constants/practices';

const KEYS = {
  PRACTICE_SCORES: 'habify_practice_scores',
  FOCUS_SESSIONS: 'habify_focus_sessions',
  MEDICINES: 'habify_medicines',
  MEDICINE_LOGS: 'habify_medicine_logs',
  CUSTOM_PRACTICES: 'habify_custom_practices',
  EXERCISES: 'habify_exercises',
  EXERCISE_LOGS: 'habify_exercise_logs',
  EXERCISE_SETTINGS: 'habify_exercise_settings',
  CHALLENGES: 'habify_challenges',
  CHALLENGE_LOGS: 'habify_challenge_logs',
};

async function getAll<T>(key: string): Promise<T[]> {
  try {
    const json = await AsyncStorage.getItem(key);
    return json ? JSON.parse(json) : [];
  } catch {
    return [];
  }
}

async function setAll<T>(key: string, data: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(data));
}

export const practiceStorage = {
  getAll: () => getAll<PracticeScore>(KEYS.PRACTICE_SCORES),
  save: async (score: PracticeScore): Promise<void> => {
    const scores = await getAll<PracticeScore>(KEYS.PRACTICE_SCORES);
    const idx = scores.findIndex(s => s.date === score.date && s.topic === score.topic);
    if (idx >= 0) scores[idx] = score; else scores.push(score);
    await setAll(KEYS.PRACTICE_SCORES, scores);
  },
  getForDate: async (date: string): Promise<PracticeScore[]> => {
    const scores = await getAll<PracticeScore>(KEYS.PRACTICE_SCORES);
    return scores.filter(s => s.date === date);
  },
  delete: async (date: string, topic: string): Promise<void> => {
    const scores = await getAll<PracticeScore>(KEYS.PRACTICE_SCORES);
    await setAll(KEYS.PRACTICE_SCORES, scores.filter(s => !(s.date === date && s.topic === topic)));
  },
};

export const focusStorage = {
  getAll: () => getAll<FocusSession>(KEYS.FOCUS_SESSIONS),
  save: async (session: FocusSession): Promise<void> => {
    const sessions = await getAll<FocusSession>(KEYS.FOCUS_SESSIONS);
    const idx = sessions.findIndex(s => s.id === session.id);
    if (idx >= 0) sessions[idx] = session; else sessions.push(session);
    await setAll(KEYS.FOCUS_SESSIONS, sessions);
  },
};

export const medicineStorage = {
  getAll: () => getAll<Medicine>(KEYS.MEDICINES),
  save: async (medicine: Medicine): Promise<void> => {
    const medicines = await getAll<Medicine>(KEYS.MEDICINES);
    const idx = medicines.findIndex(m => m.id === medicine.id);
    if (idx >= 0) medicines[idx] = medicine; else medicines.push(medicine);
    await setAll(KEYS.MEDICINES, medicines);
  },
  delete: async (id: string): Promise<void> => {
    const medicines = await getAll<Medicine>(KEYS.MEDICINES);
    await setAll(KEYS.MEDICINES, medicines.filter(m => m.id !== id));
  },
};

export const medicineLogStorage = {
  getAll: () => getAll<MedicineLog>(KEYS.MEDICINE_LOGS),
  save: async (log: MedicineLog): Promise<void> => {
    const logs = await getAll<MedicineLog>(KEYS.MEDICINE_LOGS);
    const idx = logs.findIndex(l => l.medicineId === log.medicineId && l.date === log.date);
    if (idx >= 0) logs[idx] = log; else logs.push(log);
    await setAll(KEYS.MEDICINE_LOGS, logs);
  },
  getForDate: async (date: string): Promise<MedicineLog[]> => {
    const logs = await getAll<MedicineLog>(KEYS.MEDICINE_LOGS);
    return logs.filter(l => l.date === date);
  },
};

export const customPracticeStorage = {
  getAll: () => getAll<PracticeDefinition>(KEYS.CUSTOM_PRACTICES),
  save: async (practice: PracticeDefinition): Promise<void> => {
    const practices = await getAll<PracticeDefinition>(KEYS.CUSTOM_PRACTICES);
    const idx = practices.findIndex(p => p.id === practice.id);
    if (idx >= 0) practices[idx] = practice; else practices.push(practice);
    await setAll(KEYS.CUSTOM_PRACTICES, practices);
  },
  delete: async (id: string): Promise<void> => {
    const practices = await getAll<PracticeDefinition>(KEYS.CUSTOM_PRACTICES);
    await setAll(KEYS.CUSTOM_PRACTICES, practices.filter(p => p.id !== id));
  },
};

export const exerciseStorage = {
  getAll: () => getAll<Exercise>(KEYS.EXERCISES),
  save: async (exercise: Exercise): Promise<void> => {
    const list = await getAll<Exercise>(KEYS.EXERCISES);
    const idx = list.findIndex(e => e.id === exercise.id);
    if (idx >= 0) list[idx] = exercise; else list.push(exercise);
    await setAll(KEYS.EXERCISES, list);
  },
  delete: async (id: string): Promise<void> => {
    const list = await getAll<Exercise>(KEYS.EXERCISES);
    await setAll(KEYS.EXERCISES, list.filter(e => e.id !== id));
  },
  initDefaults: async (defaults: Exercise[]): Promise<void> => {
    const existing = await getAll<Exercise>(KEYS.EXERCISES);
    if (existing.length === 0) await setAll(KEYS.EXERCISES, defaults);
  },
};

export const exerciseLogStorage = {
  getAll: () => getAll<ExerciseLog>(KEYS.EXERCISE_LOGS),
  save: async (log: ExerciseLog): Promise<void> => {
    const logs = await getAll<ExerciseLog>(KEYS.EXERCISE_LOGS);
    const idx = logs.findIndex(l => l.exerciseId === log.exerciseId && l.date === log.date);
    if (idx >= 0) logs[idx] = log; else logs.push(log);
    await setAll(KEYS.EXERCISE_LOGS, logs);
  },
  getForDate: async (date: string): Promise<ExerciseLog[]> => {
    const logs = await getAll<ExerciseLog>(KEYS.EXERCISE_LOGS);
    return logs.filter(l => l.date === date);
  },
};

const DEFAULT_EXERCISE_SETTINGS: ExerciseSettings = {
  enabled: true,
  intervalMinutes: 60,
  startHour: 9,
  endHour: 18,
  notificationIds: [],
};

export const challengeStorage = {
  getAll: () => getAll<Challenge>(KEYS.CHALLENGES),
  save: async (challenge: Challenge): Promise<void> => {
    const list = await getAll<Challenge>(KEYS.CHALLENGES);
    const idx = list.findIndex(c => c.id === challenge.id);
    if (idx >= 0) list[idx] = challenge; else list.push(challenge);
    await setAll(KEYS.CHALLENGES, list);
  },
  delete: async (id: string): Promise<void> => {
    const list = await getAll<Challenge>(KEYS.CHALLENGES);
    await setAll(KEYS.CHALLENGES, list.filter(c => c.id !== id));
  },
};

export const challengeLogStorage = {
  getAll: () => getAll<ChallengeLog>(KEYS.CHALLENGE_LOGS),
  save: async (log: ChallengeLog): Promise<void> => {
    const logs = await getAll<ChallengeLog>(KEYS.CHALLENGE_LOGS);
    const idx = logs.findIndex(l => l.id === log.id);
    if (idx >= 0) logs[idx] = log; else logs.push(log);
    await setAll(KEYS.CHALLENGE_LOGS, logs);
  },
  getForDate: async (date: string): Promise<ChallengeLog[]> => {
    const logs = await getAll<ChallengeLog>(KEYS.CHALLENGE_LOGS);
    return logs.filter(l => l.date === date);
  },
  getAll7Days: async (dates: string[]): Promise<ChallengeLog[]> => {
    const logs = await getAll<ChallengeLog>(KEYS.CHALLENGE_LOGS);
    return logs.filter(l => dates.includes(l.date));
  },
};

export const exerciseSettingsStorage = {
  get: async (): Promise<ExerciseSettings> => {
    try {
      const json = await AsyncStorage.getItem(KEYS.EXERCISE_SETTINGS);
      return json ? { ...DEFAULT_EXERCISE_SETTINGS, ...JSON.parse(json) } : DEFAULT_EXERCISE_SETTINGS;
    } catch {
      return DEFAULT_EXERCISE_SETTINGS;
    }
  },
  save: async (settings: ExerciseSettings): Promise<void> => {
    await AsyncStorage.setItem(KEYS.EXERCISE_SETTINGS, JSON.stringify(settings));
  },
};
