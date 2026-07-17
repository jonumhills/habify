import { useFonts } from 'expo-font';
import { Stack, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as Linking from 'expo-linking';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../utils/supabase';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

const ONBOARDING_KEY = '@habify:onboarding_done';

async function handleDeepLink(url: string) {
  if (!url) return;
  try {
    if (url.includes('code=')) {
      await supabase.auth.exchangeCodeForSession(url);
      return;
    }
    if (url.includes('access_token=')) {
      const fragment = url.split('#')[1] ?? '';
      const params = new URLSearchParams(fragment);
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');
      if (access_token && refresh_token) {
        await supabase.auth.setSession({ access_token, refresh_token });
      }
    }
  } catch (e) {
    console.error('Deep link auth error:', e);
  }
}

function RootLayoutNav() {
  const { session, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    const navigate = async () => {
      if (!isSupabaseConfigured()) {
        const done = await AsyncStorage.getItem(ONBOARDING_KEY);
        if (!done) router.replace('/onboarding' as any);
        else router.replace('/(tabs)');
        return;
      }
      if (!session) {
        router.replace('/sign-in' as any);
        return;
      }
      const done = await AsyncStorage.getItem(ONBOARDING_KEY);
      if (!done) router.replace('/onboarding' as any);
      else router.replace('/(tabs)');
    };

    navigate();
  }, [session, loading]);

  useEffect(() => {
    Linking.getInitialURL().then(url => { if (url) handleDeepLink(url); });
  }, []);

  useEffect(() => {
    const sub = Linking.addEventListener('url', ({ url }) => handleDeepLink(url));
    return () => sub.remove();
  }, []);

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0C0C17' } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="sign-in" options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade', gestureEnabled: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => { if (error) throw error; }, [error]);
  useEffect(() => { if (loaded) SplashScreen.hideAsync(); }, [loaded]);

  if (!loaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <RootLayoutNav />
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
