import { Stack } from 'expo-router';
import React from 'react';

import { useGame } from '@/context/GameContext';
import { THEME_COLORS } from '@/constants/themeColors';

export default function TabsLayout() {
  const { theme } = useGame();
  const tc = THEME_COLORS[theme];
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: tc.background },
      }}
    />
  );
}
