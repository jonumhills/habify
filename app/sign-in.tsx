import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, SafeAreaView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Colors } from '../constants/Colors';
import { supabase } from '../utils/supabase';

type Step = 'email' | 'sent';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<Step>('email');
  const [loading, setLoading] = useState(false);

  const handleSendLink = async () => {
    if (!email.trim()) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          shouldCreateUser: true,
          emailRedirectTo: 'habify://sign-in',
        },
      });
      if (error) {
        Alert.alert('Error', error.message);
      } else {
        setStep('sent');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          {/* Hero */}
          <View style={styles.hero}>
            <Text style={styles.logo}>🧘</Text>
            <Text style={styles.appName}>Habify</Text>
            <Text style={styles.tagline}>Track what matters, every day.</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            {step === 'email' ? (
              <>
                <Text style={styles.cardTitle}>Sign in</Text>
                <Text style={styles.cardSub}>
                  Enter your email — we'll send you a sign-in link.
                </Text>

                <Text style={styles.label}>Email address</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor={Colors.textDisabled}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoFocus
                  returnKeyType="send"
                  onSubmitEditing={handleSendLink}
                />

                <TouchableOpacity
                  style={[styles.btn, (!email.trim() || loading) && styles.btnDisabled]}
                  onPress={handleSendLink}
                  disabled={!email.trim() || loading}
                >
                  {loading
                    ? <ActivityIndicator color={Colors.white} />
                    : <Text style={styles.btnText}>Send link →</Text>}
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.sentEmoji}>📬</Text>
                <Text style={styles.cardTitle}>Check your email</Text>
                <Text style={styles.cardSub}>
                  We sent a sign-in link to{'\n'}
                  <Text style={{ color: Colors.primary, fontWeight: '600' }}>{email}</Text>
                </Text>

                <View style={styles.instructionBox}>
                  <Text style={styles.instructionText}>
                    Tap the <Text style={{ fontWeight: '700', color: Colors.text }}>"Sign in"</Text> link
                    in the email — this app will open automatically and you'll be signed in.
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.resendBtn}
                  onPress={() => { setStep('email'); }}
                >
                  <Text style={styles.resendText}>Use a different email</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.btn, loading && styles.btnDisabled]}
                  onPress={handleSendLink}
                  disabled={loading}
                >
                  {loading
                    ? <ActivityIndicator color={Colors.white} />
                    : <Text style={styles.btnText}>Resend link</Text>}
                </TouchableOpacity>
              </>
            )}
          </View>

          <Text style={styles.footer}>
            Your data is private and only visible to you.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },

  hero: { alignItems: 'center', marginBottom: 40 },
  logo: { fontSize: 64, marginBottom: 12 },
  appName: { fontSize: 38, fontWeight: '900', color: Colors.text, letterSpacing: -1 },
  tagline: { fontSize: 15, color: Colors.textMuted, marginTop: 6 },

  card: {
    backgroundColor: Colors.surface, borderRadius: 24,
    padding: 24, borderWidth: 1, borderColor: Colors.border,
  },
  sentEmoji: { fontSize: 40, textAlign: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 22, fontWeight: '800', color: Colors.text, marginBottom: 6 },
  cardSub: { fontSize: 14, color: Colors.textMuted, lineHeight: 20, marginBottom: 20 },

  label: {
    fontSize: 11, fontWeight: '700', color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8,
  },
  input: {
    backgroundColor: Colors.surfaceElevated, borderRadius: 14,
    borderWidth: 1, borderColor: Colors.border,
    padding: 14, fontSize: 16, color: Colors.text, marginBottom: 16,
  },

  btn: {
    backgroundColor: Colors.primary, borderRadius: 14,
    height: 52, alignItems: 'center', justifyContent: 'center',
  },
  btnDisabled: { backgroundColor: Colors.border },
  btnText: { fontSize: 16, fontWeight: '700', color: Colors.white },

  instructionBox: {
    backgroundColor: Colors.surfaceElevated, borderRadius: 14,
    padding: 16, marginBottom: 16, borderWidth: 1, borderColor: Colors.border,
  },
  instructionText: { fontSize: 14, color: Colors.textMuted, lineHeight: 22 },

  resendBtn: { alignItems: 'center', marginBottom: 12 },
  resendText: { fontSize: 13, color: Colors.textMuted },

  footer: {
    fontSize: 12, color: Colors.textDisabled,
    textAlign: 'center', marginTop: 24,
  },
});
