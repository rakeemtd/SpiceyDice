import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { Alert } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { GameProvider, useGame } from '@/context/GameContext';
import { THEME_COLORS } from '@/constants/themeColors';
import { initializeRevenueCat, SubscriptionProvider } from '@/lib/revenuecat';

SplashScreen.preventAutoHideAsync();

try {
  initializeRevenueCat();
} catch (err: any) {
  Alert.alert('RevenueCat Unavailable', err?.message ?? 'Unknown error');
}

const queryClient = new QueryClient();

function RootLayoutNav() {
  const { theme } = useGame();
  const tc = THEME_COLORS[theme];

  return (
    <Stack
      screenOptions={{
        headerBackTitle: 'Back',
        headerStyle: { backgroundColor: tc.background },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontFamily: 'Inter_600SemiBold', color: '#FFFFFF' },
        contentStyle: { backgroundColor: tc.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="customize"
        options={{
          title: 'Customize Challenges',
          headerStyle: { backgroundColor: tc.background },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { fontFamily: 'Inter_600SemiBold', fontSize: 17 },
        }}
      />
      <Stack.Screen
        name="paywall"
        options={{
          title: 'Go Premium',
          presentation: 'modal',
          headerStyle: { backgroundColor: '#04001a' },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { fontFamily: 'Inter_600SemiBold', fontSize: 17, color: '#FFFFFF' },
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <GameProvider>
                <SubscriptionProvider>
                  <RootLayoutNav />
                </SubscriptionProvider>
              </GameProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
