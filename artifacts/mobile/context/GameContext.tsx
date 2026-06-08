import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { Challenge, DEFAULT_CHALLENGES } from '@/constants/challenges';
import { ThemeKey } from '@/constants/themeColors';

const STORAGE_KEY = '@tod_custom_challenges';

interface GameContextValue {
  theme: ThemeKey;
  setTheme: (theme: ThemeKey) => void;
  challenges: Challenge[];
  currentChallenge: Challenge | null;
  setCurrentChallenge: (c: Challenge | null) => void;
  addCustomChallenge: (text: string, theme: ThemeKey) => Promise<void>;
  removeCustomChallenge: (id: string) => Promise<void>;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeKey>('funny');
  const [customChallenges, setCustomChallenges] = useState<Challenge[]>([]);
  const [currentChallenge, setCurrentChallenge] = useState<Challenge | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setCustomChallenges(JSON.parse(raw));
        } catch {
          // ignore
        }
      }
    });
  }, []);

  const persist = useCallback(async (updated: Challenge[]) => {
    setCustomChallenges(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, []);

  const addCustomChallenge = useCallback(
    async (text: string, challengeTheme: ThemeKey) => {
      const newChallenge: Challenge = {
        id: `custom_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        text: text.trim(),
        theme: challengeTheme,
        isCustom: true,
      };
      await persist([...customChallenges, newChallenge]);
    },
    [customChallenges, persist],
  );

  const removeCustomChallenge = useCallback(
    async (id: string) => {
      await persist(customChallenges.filter((c) => c.id !== id));
    },
    [customChallenges, persist],
  );

  const challenges = [...DEFAULT_CHALLENGES, ...customChallenges];

  return (
    <GameContext.Provider
      value={{
        theme,
        setTheme,
        challenges,
        currentChallenge,
        setCurrentChallenge,
        addCustomChallenge,
        removeCustomChallenge,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
