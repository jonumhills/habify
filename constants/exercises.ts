import { Exercise } from '../types';

export const MUSCLE_COLORS: Record<string, string> = {
  neck: '#74C0FC',
  chest: '#FF6B6B',
  shoulders: '#FF8C42',
  triceps: '#F783AC',
  biceps: '#CC5DE8',
  back: '#7B68EE',
  core: '#FFD43B',
  abs: '#FFE066',
  obliques: '#FFA94D',
  quads: '#51CF66',
  glutes: '#A9E34B',
  hamstrings: '#20C997',
  calves: '#38D9A9',
};

export const DEFAULT_EXERCISES: Exercise[] = [
  { id: 'neck_exercise', name: 'Neck Exercise', muscles: ['neck'], isCustom: false, createdAt: 0 },
  { id: 'push_ups', name: 'Push Ups', muscles: ['chest', 'shoulders', 'triceps'], isCustom: false, createdAt: 0 },
  { id: 'pike_push_ups', name: 'Pike Push Ups', muscles: ['shoulders', 'triceps'], isCustom: false, createdAt: 0 },
  { id: 'sit_ups', name: 'Sit Ups', muscles: ['core', 'abs'], isCustom: false, createdAt: 0 },
  { id: 'squats', name: 'Squats', muscles: ['quads', 'glutes', 'hamstrings'], isCustom: false, createdAt: 0 },
  { id: 'lunges', name: 'Lunges', muscles: ['quads', 'glutes', 'hamstrings'], isCustom: false, createdAt: 0 },
  { id: 'wall_sits', name: 'Wall Sits', muscles: ['quads', 'glutes'], isCustom: false, createdAt: 0 },
  { id: 'russian_twists', name: 'Russian Twists', muscles: ['core', 'obliques'], isCustom: false, createdAt: 0 },
  { id: 'towel_twists', name: 'Towel Twists', muscles: ['core', 'obliques'], isCustom: false, createdAt: 0 },
];

export const ALL_MUSCLES = Object.keys(MUSCLE_COLORS);

export const INTERVAL_OPTIONS = [
  { label: '30 min', value: 30 },
  { label: '45 min', value: 45 },
  { label: '1 hour', value: 60 },
  { label: '1.5 hours', value: 90 },
  { label: '2 hours', value: 120 },
];
