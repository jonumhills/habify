export interface PracticeScore {
  id: string;
  date: string; // YYYY-MM-DD
  topic: string;
  score: number; // 1-10
  timestamp: number;
}

export interface FocusSession {
  id: string;
  date: string; // YYYY-MM-DD
  duration: number;
  targetDuration: number;
  completed: boolean;
  timestamp: number;
}

export interface Medicine {
  id: string;
  name: string;
  dose: string;
  unit: string;
  reminderTimes: string[];
  notificationIds: string[];
  createdAt: number;
}

export interface MedicineLog {
  id: string;
  medicineId: string;
  date: string;
  taken: boolean;
  takenAt?: number;
}

export interface Exercise {
  id: string;
  name: string;
  muscles: string[];
  isCustom: boolean;
  createdAt: number;
}

export interface ExerciseLog {
  id: string;
  exerciseId: string;
  date: string; // YYYY-MM-DD
  count: number;
  lastDoneAt?: number;
}

export interface ExerciseSettings {
  enabled: boolean;
  intervalMinutes: number; // 30, 45, 60, 90, 120
  startHour: number; // default 9
  endHour: number; // default 18
  notificationIds: string[];
}

export type ChallengeScheduleType = 'interval' | 'times' | 'daily';

export interface Challenge {
  id: string;
  name: string;
  emoji: string;
  color: string;
  scheduleType: ChallengeScheduleType;
  // interval schedule
  intervalMinutes?: number;
  startHour?: number;
  endHour?: number;
  // times / daily schedule (HH:MM strings)
  times?: string[];
  enabled: boolean;
  notificationIds: string[];
  createdAt: number;
}

export interface ChallengeLog {
  id: string; // `${challengeId}_${date}_${slot}`
  challengeId: string;
  date: string; // YYYY-MM-DD
  slot: string; // HH:MM
  completed: boolean;
  completedAt?: number;
}
