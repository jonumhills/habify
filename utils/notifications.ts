import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { Medicine, Challenge } from '../types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  if (!Device.isDevice) return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('medicine', {
      name: 'Medicine Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
    await Notifications.setNotificationChannelAsync('focus', {
      name: 'Focus Timer',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleMedicineReminders(medicine: Medicine): Promise<string[]> {
  const ids: string[] = [];
  for (const time of medicine.reminderTimes) {
    const [hours, minutes] = time.split(':').map(Number);
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: '💊 Medicine Reminder',
        body: `Time to take ${medicine.name} — ${medicine.dose} ${medicine.unit}`,
        data: { medicineId: medicine.id, type: 'medicine' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: hours,
        minute: minutes,
      },
    });
    ids.push(id);
  }
  return ids;
}

export async function cancelMedicineReminders(notificationIds: string[]): Promise<void> {
  for (const id of notificationIds) {
    await Notifications.cancelScheduledNotificationAsync(id);
  }
}

export async function sendPomodoroCompleteNotification(): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🍅 Pomodoro Complete!',
      body: 'Great work! Time for a 5-minute break.',
      data: { type: 'focus' },
    },
    trigger: null,
  });
}

export async function scheduleExerciseReminders(
  intervalMinutes: number,
  startHour: number,
  endHour: number,
): Promise<string[]> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('exercise', {
      name: 'Exercise Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 200, 100, 200],
    });
  }

  const ids: string[] = [];
  const stepMs = intervalMinutes * 60 * 1000;
  const startMs = startHour * 60 * 60 * 1000;
  const endMs = endHour * 60 * 60 * 1000;

  for (let ms = startMs; ms < endMs; ms += stepMs) {
    const hour = Math.floor(ms / 3600000);
    const minute = Math.floor((ms % 3600000) / 60000);
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: '💪 Exercise Time!',
        body: 'Quick break — do a set and keep moving.',
        data: { type: 'exercise' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });
    ids.push(id);
  }
  return ids;
}

export async function cancelExerciseReminders(notificationIds: string[]): Promise<void> {
  for (const id of notificationIds) {
    await Notifications.cancelScheduledNotificationAsync(id);
  }
}

export function getSlotsForChallenge(challenge: Challenge): string[] {
  const pad = (n: number) => String(n).padStart(2, '0');
  if (challenge.scheduleType === 'interval') {
    const slots: string[] = [];
    const startMin = (challenge.startHour ?? 9) * 60;
    const endMin = (challenge.endHour ?? 18) * 60;
    const step = challenge.intervalMinutes ?? 60;
    for (let m = startMin; m < endMin; m += step) {
      slots.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
    }
    return slots;
  }
  return challenge.times ?? [];
}

export async function scheduleChallengeNotifications(challenge: Challenge): Promise<string[]> {
  if (!challenge.enabled) return [];

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('challenges', {
      name: 'Challenge Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 200, 100, 200],
    });
  }

  const slots = getSlotsForChallenge(challenge);
  const ids: string[] = [];
  for (const slot of slots) {
    const [hour, minute] = slot.split(':').map(Number);
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `${challenge.emoji} ${challenge.name}`,
        body: 'Time to check in on your challenge!',
        data: { type: 'challenge', challengeId: challenge.id, slot },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });
    ids.push(id);
  }
  return ids;
}

export async function cancelChallengeNotifications(notificationIds: string[]): Promise<void> {
  for (const id of notificationIds) {
    await Notifications.cancelScheduledNotificationAsync(id);
  }
}
