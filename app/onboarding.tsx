import React, { useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  Dimensions, ScrollView, NativeSyntheticEvent, NativeScrollEvent,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { Colors } from '../constants/Colors';

const { width } = Dimensions.get('window');

export const ONBOARDING_KEY = '@habify:onboarding_done';

const SLIDES = [
  {
    emoji: '✨',
    title: 'Welcome to\nHabify',
    subtitle: 'Build powerful daily habits,\none day at a time.',
    accent: Colors.primary,
    features: null,
  },
  {
    emoji: '📋',
    title: 'Track\nEverything',
    subtitle: 'Five habit types, beautifully unified in one place.',
    accent: Colors.analytics,
    features: [
      { emoji: '🧘', label: 'Daily Practice', color: Colors.primary },
      { emoji: '🍅', label: 'Focus Timer', color: Colors.focus },
      { emoji: '💊', label: 'Medicine', color: Colors.medicine },
      { emoji: '💪', label: 'Exercise', color: Colors.exercise },
      { emoji: '🎯', label: 'Challenges', color: Colors.challenge },
    ],
  },
  {
    emoji: '🔥',
    title: 'Build Your\nStreak',
    subtitle: 'Small wins every day add up to life-changing results.',
    accent: Colors.focus,
    features: null,
  },
];

export default function OnboardingScreen() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / width);
    setCurrentSlide(idx);
  };

  const goNext = () => {
    if (currentSlide < SLIDES.length - 1) {
      scrollRef.current?.scrollTo({ x: (currentSlide + 1) * width, animated: true });
    } else {
      finishOnboarding();
    }
  };

  const finishOnboarding = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'done');
    router.replace('/(tabs)');
  };

  const slide = SLIDES[currentSlide];

  return (
    <SafeAreaView style={styles.safe}>
      {/* Skip button */}
      {currentSlide < SLIDES.length - 1 && (
        <TouchableOpacity style={styles.skipBtn} onPress={finishOnboarding}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      )}

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
      >
        {SLIDES.map((s, idx) => (
          <View key={idx} style={styles.slide}>
            {/* Big emoji */}
            <View style={[styles.emojiRing, { backgroundColor: s.accent + '20', borderColor: s.accent + '40' }]}>
              <Text style={styles.emojiLarge}>{s.emoji}</Text>
            </View>

            <Text style={styles.title}>{s.title}</Text>
            <Text style={styles.subtitle}>{s.subtitle}</Text>

            {/* Feature grid for slide 2 */}
            {s.features && (
              <View style={styles.featureGrid}>
                {s.features.map(f => (
                  <View key={f.label} style={[styles.featureCard, { borderColor: f.color + '40', backgroundColor: f.color + '14' }]}>
                    <Text style={styles.featureEmoji}>{f.emoji}</Text>
                    <Text style={[styles.featureLabel, { color: f.color }]}>{f.label}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Streak visual for slide 3 */}
            {idx === 2 && (
              <View style={styles.streakVisual}>
                {[3, 5, 7, 4, 8, 6, 10].map((h, i) => (
                  <View key={i} style={styles.streakBarWrap}>
                    <View
                      style={[
                        styles.streakBar,
                        {
                          height: h * 8,
                          backgroundColor: i === 6 ? Colors.focus : Colors.focus + '55',
                        },
                      ]}
                    />
                  </View>
                ))}
                <View style={styles.streakLabel}>
                  <Text style={styles.streakFire}>🔥</Text>
                  <Text style={styles.streakNum}>7</Text>
                  <Text style={styles.streakText}>day streak!</Text>
                </View>
              </View>
            )}
          </View>
        ))}
      </ScrollView>

      {/* Bottom: dots + button */}
      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === currentSlide
                  ? { backgroundColor: slide.accent, width: 20 }
                  : { backgroundColor: Colors.border },
              ]}
            />
          ))}
        </View>

        <TouchableOpacity
          style={[styles.nextBtn, { backgroundColor: slide.accent }]}
          onPress={goNext}
        >
          <Text style={styles.nextBtnText}>
            {currentSlide === SLIDES.length - 1 ? "Let's Go! 🚀" : 'Next →'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },

  skipBtn: { position: 'absolute', top: 56, right: 24, zIndex: 10, padding: 8 },
  skipText: { fontSize: 14, color: Colors.textMuted, fontWeight: '600' },

  slide: {
    width,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    paddingTop: 80,
  },

  emojiRing: {
    width: 120, height: 120, borderRadius: 36, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center', marginBottom: 32,
  },
  emojiLarge: { fontSize: 52 },

  title: {
    fontSize: 38, fontWeight: '900', color: Colors.text,
    textAlign: 'center', lineHeight: 46, marginBottom: 16, letterSpacing: -1,
  },
  subtitle: {
    fontSize: 17, color: Colors.textMuted, textAlign: 'center',
    lineHeight: 26, marginBottom: 32,
  },

  // Feature grid (slide 2)
  featureGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  featureCard: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14, borderWidth: 1.5,
  },
  featureEmoji: { fontSize: 20 },
  featureLabel: { fontSize: 14, fontWeight: '700' },

  // Streak visual (slide 3)
  streakVisual: { alignItems: 'center', gap: 12 },
  streakBarWrap: { alignItems: 'center', justifyContent: 'flex-end', height: 90 },
  streakBar: { width: 28, borderRadius: 8 },
  streakLabel: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  streakFire: { fontSize: 28 },
  streakNum: { fontSize: 32, fontWeight: '900', color: Colors.focus },
  streakText: { fontSize: 16, color: Colors.textMuted, fontWeight: '600' },

  // Footer
  footer: { padding: 24, paddingBottom: 40, gap: 20 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { height: 6, borderRadius: 3 },
  nextBtn: {
    height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
  },
  nextBtnText: { fontSize: 18, fontWeight: '800', color: Colors.white },
});
