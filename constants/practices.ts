export interface PracticeDefinition {
  id: string;
  name: string;
  emoji: string;
  color: string;
  description: string;
}

export const PRACTICES: PracticeDefinition[] = [
  {
    id: 'mindful',
    name: 'Mindful',
    emoji: '🧘',
    color: '#7B68EE',
    description: 'How present and aware were you today?',
  },
  {
    id: 'clarity',
    name: 'Clarity',
    emoji: '💎',
    color: '#4DABF7',
    description: 'How clear was your thinking today?',
  },
  {
    id: 'gratitude',
    name: 'Gratitude',
    emoji: '🙏',
    color: '#51CF66',
    description: 'How grateful did you feel today?',
  },
  {
    id: 'patience',
    name: 'Patience',
    emoji: '⏳',
    color: '#FFD43B',
    description: 'How patient were you with yourself and others?',
  },
  {
    id: 'overthinking',
    name: 'Overthinking',
    emoji: '🌀',
    color: '#FF6B6B',
    description: 'How well did you manage overthinking? (10 = not at all)',
  },
  {
    id: 'decision_making',
    name: 'Decision Making',
    emoji: '🎯',
    color: '#F783AC',
    description: 'How decisive and confident were you today?',
  },
];
