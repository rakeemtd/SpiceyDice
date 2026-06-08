import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { THEME_COLORS, ThemeKey } from '@/constants/themeColors';
import { useGame } from '@/context/GameContext';
import { useSubscription } from '@/lib/revenuecat';

const DICE_ICONS = ['dice-1', 'dice-2', 'dice-3', 'dice-4', 'dice-5', 'dice-6'] as const;

export default function GameScreen() {
  const insets = useSafeAreaInsets();
  const { theme, setTheme, challenges, setCurrentChallenge } = useGame();
  const { isSubscribed } = useSubscription();
  const tc = THEME_COLORS[theme];

  const [displayText, setDisplayText] = useState('');
  const [hasRolled, setHasRolled] = useState(false);
  const [isRolling, setIsRolling] = useState(false);
  const [diceIconName, setDiceIconName] = useState<(typeof DICE_ICONS)[number]>('dice-5');

  const rotateAnim = useSharedValue(0);
  const scaleAnim = useSharedValue(1);
  const flashIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const activeChallenges = challenges.filter((c) => c.theme === theme);

  const handleRoll = useCallback(() => {
    if (isRolling || activeChallenges.length === 0) return;
    setIsRolling(true);

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }

    if (flashIntervalRef.current) clearInterval(flashIntervalRef.current);

    let flashCount = 0;
    flashIntervalRef.current = setInterval(() => {
      const randomChallenge =
        activeChallenges[Math.floor(Math.random() * activeChallenges.length)];
      setDisplayText(randomChallenge.text);
      const randomIcon = DICE_ICONS[Math.floor(Math.random() * DICE_ICONS.length)];
      setDiceIconName(randomIcon);
      flashCount++;
      if (flashCount >= 12 && flashIntervalRef.current) {
        clearInterval(flashIntervalRef.current);
        flashIntervalRef.current = null;
      }
    }, 75);

    const newRotation = rotateAnim.value + 1080;
    rotateAnim.value = withTiming(newRotation, {
      duration: 950,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });
    scaleAnim.value = withSequence(
      withTiming(0.72, { duration: 180, easing: Easing.out(Easing.quad) }),
      withSpring(1, { damping: 7, stiffness: 110, mass: 0.8 }),
    );

    setTimeout(() => {
      if (flashIntervalRef.current) {
        clearInterval(flashIntervalRef.current);
        flashIntervalRef.current = null;
      }
      const final = activeChallenges[Math.floor(Math.random() * activeChallenges.length)];
      setDisplayText(final.text);
      setDiceIconName('dice-6');
      setCurrentChallenge(final);
      setHasRolled(true);
      setIsRolling(false);

      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    }, 980);
  }, [isRolling, activeChallenges, rotateAnim, scaleAnim, setCurrentChallenge]);

  const handleThemeSwitch = useCallback(
    (newTheme: ThemeKey) => {
      if (newTheme === theme) return;
      if (newTheme === 'spicy' && !isSubscribed) {
        router.push('/paywall');
        return;
      }
      setTheme(newTheme);
      setHasRolled(false);
      setDisplayText('');
      setCurrentChallenge(null);
      if (Platform.OS !== 'web') {
        Haptics.selectionAsync();
      }
    },
    [theme, setTheme, setCurrentChallenge, isSubscribed],
  );

  const diceStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotateAnim.value}deg` }, { scale: scaleAnim.value }],
  }));

  const topPad = Platform.OS === 'web' ? 67 + insets.top : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: tc.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad + 12,
            backgroundColor: tc.background,
          },
        ]}
      >
        <Text style={styles.title}>Truth or Dare</Text>

        {/* Theme Switcher */}
        <View style={styles.themeSwitcher}>
          <TouchableOpacity
            onPress={() => handleThemeSwitch('funny')}
            style={[
              styles.themePill,
              theme === 'funny'
                ? { backgroundColor: THEME_COLORS.funny.pillActive, borderColor: THEME_COLORS.funny.pillActive }
                : { backgroundColor: THEME_COLORS.funny.pillInactiveBg, borderColor: THEME_COLORS.funny.pillInactiveBorder },
            ]}
            activeOpacity={0.75}
          >
            <MaterialCommunityIcons
              name="emoticon-lol"
              size={16}
              color={theme === 'funny' ? '#fff' : THEME_COLORS.funny.primary}
            />
            <Text
              style={[
                styles.pillText,
                { color: theme === 'funny' ? '#fff' : THEME_COLORS.funny.primary },
              ]}
            >
              Funny
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleThemeSwitch('spicy')}
            style={[
              styles.themePill,
              theme === 'spicy'
                ? { backgroundColor: THEME_COLORS.spicy.pillActive, borderColor: THEME_COLORS.spicy.pillActive }
                : { backgroundColor: THEME_COLORS.spicy.pillInactiveBg, borderColor: THEME_COLORS.spicy.pillInactiveBorder },
            ]}
            activeOpacity={0.75}
          >
            <MaterialCommunityIcons
              name="fire"
              size={16}
              color={theme === 'spicy' ? '#fff' : THEME_COLORS.spicy.primary}
            />
            <Text
              style={[
                styles.pillText,
                { color: theme === 'spicy' ? '#fff' : THEME_COLORS.spicy.primary },
              ]}
            >
              Spicy
            </Text>
            {!isSubscribed && (
              <MaterialCommunityIcons name="lock" size={12} color={theme === 'spicy' ? '#fff' : THEME_COLORS.spicy.primary} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Dice Area */}
      <View style={styles.diceArea}>
        <Animated.View style={[diceStyle, styles.diceWrapper]}>
          <View
            style={[
              styles.cardShadow,
              { shadowColor: tc.primary },
            ]}
          >
            <LinearGradient
              colors={tc.cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.card, { borderColor: tc.cardBorder }]}
            >
              <View style={styles.cornersTop}>
                <View style={[styles.dot, { backgroundColor: tc.primary }]} />
                <View style={[styles.dot, { backgroundColor: tc.primary }]} />
              </View>

              <View style={styles.centerContent}>
                {!hasRolled ? (
                  <>
                    <MaterialCommunityIcons
                      name={isRolling ? diceIconName : 'dice-5'}
                      size={88}
                      color={tc.primary}
                    />
                    <Text style={[styles.tapHint, { color: tc.textMuted }]}>
                      {isRolling
                        ? 'Rolling...'
                        : Platform.OS === 'web'
                          ? 'Click Roll to play'
                          : 'Tap Roll to play'}
                    </Text>
                  </>
                ) : (
                  <>
                    <View
                      style={[
                        styles.categoryPill,
                        {
                          backgroundColor: tc.primary + '25',
                          borderColor: tc.primary + '50',
                        },
                      ]}
                    >
                      <Text style={[styles.categoryLabel, { color: tc.secondary }]}>
                        {tc.label}
                      </Text>
                    </View>
                    <Text style={[styles.challengeText, { color: tc.text }]}>
                      {displayText}
                    </Text>
                  </>
                )}
              </View>

              <View style={styles.cornersBottom}>
                <View style={[styles.dot, { backgroundColor: tc.primary }]} />
                <View style={[styles.dot, { backgroundColor: tc.primary }]} />
              </View>
            </LinearGradient>
          </View>
        </Animated.View>

        {hasRolled && !isRolling && (
          <Text style={[styles.rollAgainHint, { color: tc.textMuted }]}>
            Roll again to get a new challenge
          </Text>
        )}
      </View>

      {/* Bottom Controls */}
      <View
        style={[
          styles.bottomControls,
          { paddingBottom: bottomPad + 16 },
        ]}
      >
        <Pressable
          onPress={handleRoll}
          disabled={isRolling}
          style={({ pressed }) => [
            styles.rollButtonShadow,
            { shadowColor: tc.buttonGlow },
            pressed && { opacity: 0.85 },
          ]}
        >
          <LinearGradient
            colors={isRolling ? ['#555', '#333'] : tc.buttonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.rollButton}
          >
            <MaterialCommunityIcons name="dice-multiple" size={22} color="#fff" />
            <Text style={styles.rollButtonText}>
              {isRolling ? 'Rolling...' : hasRolled ? 'Roll Again' : 'Roll the Dice'}
            </Text>
          </LinearGradient>
        </Pressable>

        <View style={styles.bottomLinks}>
          <TouchableOpacity
            onPress={() => {
              if (!isSubscribed) {
                router.push('/paywall');
                return;
              }
              router.push('/customize');
            }}
            style={styles.customizeLink}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="pencil-plus-outline" size={16} color={tc.textMuted} />
            <Text style={[styles.customizeLinkText, { color: tc.textMuted }]}>
              Customize
            </Text>
            {!isSubscribed && (
              <MaterialCommunityIcons name="lock" size={12} color={tc.textMuted} />
            )}
          </TouchableOpacity>

          {!isSubscribed && (
            <TouchableOpacity
              onPress={() => router.push('/paywall')}
              style={styles.premiumLink}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="crown" size={16} color="#FFD700" />
              <Text style={styles.premiumLinkText}>Go Premium</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    alignItems: 'center',
    gap: 14,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  themeSwitcher: {
    flexDirection: 'row',
    gap: 10,
  },
  themePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 40,
    borderWidth: 1.5,
  },
  pillText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  diceArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  diceWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardShadow: {
    borderRadius: 28,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 28,
    elevation: 20,
    width: 300,
    height: 300,
  },
  card: {
    width: 300,
    height: 300,
    borderRadius: 28,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    overflow: 'hidden',
  },
  cornersTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  cornersBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  dot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    opacity: 0.3,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: 12,
  },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryLabel: {
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 2,
  },
  challengeText: {
    fontSize: 19,
    fontFamily: 'Inter_600SemiBold',
    textAlign: 'center',
    lineHeight: 27,
  },
  tapHint: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    marginTop: 4,
  },
  rollAgainHint: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
  },
  bottomControls: {
    paddingHorizontal: 24,
    paddingTop: 8,
    alignItems: 'center',
    gap: 14,
  },
  rollButtonShadow: {
    borderRadius: 20,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 10,
    width: '100%',
  },
  rollButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
    borderRadius: 20,
    width: '100%',
  },
  rollButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.3,
  },
  bottomLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  customizeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  customizeLinkText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  premiumLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: 'rgba(255,215,0,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.3)',
  },
  premiumLinkText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFD700',
  },
});
