import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Colors } from '../../constants/Colors';
import { formatTime } from '../../utils/dateUtils';

interface Props {
  progress: number; // 0-1, where 1 = full
  timeLeft: number; // seconds
  size?: number;
  color?: string;
  isRunning?: boolean;
}

export function TimerCircle({ progress, timeLeft, size = 260, color = Colors.focus, isRunning }: Props) {
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={Colors.border}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.time, { color }]}>
          {formatTime(timeLeft)}
        </Text>
        <Text style={styles.label}>
          {isRunning ? 'Focus' : timeLeft === 0 ? 'Complete!' : 'Ready'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
  },
  time: {
    fontSize: 54,
    fontWeight: '800',
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  label: {
    fontSize: 16,
    color: Colors.textMuted,
    fontWeight: '500',
    marginTop: 4,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
