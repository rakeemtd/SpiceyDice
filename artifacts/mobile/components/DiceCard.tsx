import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { THEME_COLORS, ThemeKey } from '@/constants/themeColors';

interface DiceCardProps {
  theme: ThemeKey;
  displayText: string;
  hasRolled: boolean;
  isRolling: boolean;
  onRollTrigger: (startAnimation: () => void) => void;
}

const DICE_ICONS = [
  'dice-1',
  'dice-2',
  'dice-3',
  'dice-4',
  'dice-5',
  'dice-6',
] as const;

export default function DiceCard({
  theme,
  displayText,
  hasRolled,
  isRolling,
  onRollTrigger,
}: DiceCardProps) {
  const tc = THEME_COLORS[theme];
  const rotateAnim = useSharedValue(0);
  const scaleAnim = useSharedValue(1);
  const diceIconIndex = useRef(3);

  const startAnimation = useCallback(() => {
    const newRotation = rotateAnim.value + 1080;
    rotateAnim.value = withTiming(newRotation, {
      duration: 950,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });
    scaleAnim.value = withSequence(
      withTiming(0.72, { duration: 180, easing: Easing.out(Easing.quad) }),
      withSpring(1, { damping: 7, stiffness: 110, mass: 0.8 }),
    );
  }, [rotateAnim, scaleAnim]);

  const diceAnimStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotateAnim.value}deg` }, { scale: scaleAnim.value }],
  }));

  const CARD_SIZE = 300;

  return (
    <Animated.View style={diceAnimStyle}>
      <View
        style={[
          styles.cardShadow,
          {
            shadowColor: tc.primary,
            width: CARD_SIZE,
            height: CARD_SIZE,
          },
        ]}
      >
        <LinearGradient
          colors={tc.cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.card,
            {
              borderColor: tc.cardBorder,
              width: CARD_SIZE,
              height: CARD_SIZE,
            },
          ]}
        >
          {/* Corner dot decorations */}
          <View style={styles.cornersTop}>
            <View style={[styles.dot, { backgroundColor: tc.primary, opacity: 0.35 }]} />
            <View style={[styles.dot, { backgroundColor: tc.primary, opacity: 0.35 }]} />
          </View>

          {/* Center content */}
          <View style={styles.centerContent}>
            {!hasRolled ? (
              <MaterialCommunityIcons
                name={isRolling ? (DICE_ICONS[diceIconIndex.current] ?? 'dice-5') : 'dice-5'}
                size={96}
                color={tc.primary}
                style={{ opacity: 0.9 }}
              />
            ) : (
              <>
                <View
                  style={[
                    styles.categoryPill,
                    { backgroundColor: tc.primary + '30', borderColor: tc.primary + '60' },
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
            {!hasRolled && !isRolling && (
              <Text style={[styles.tapHint, { color: tc.textMuted }]}>
                {Platform.OS === 'web' ? 'Click Roll to play' : 'Tap Roll to play'}
              </Text>
            )}
            {isRolling && (
              <Text style={[styles.rollingText, { color: tc.textMuted }]}>Rolling...</Text>
            )}
          </View>

          {/* Corner dot decorations bottom */}
          <View style={styles.cornersBottom}>
            <View style={[styles.dot, { backgroundColor: tc.primary, opacity: 0.35 }]} />
            <View style={[styles.dot, { backgroundColor: tc.primary, opacity: 0.35 }]} />
          </View>
        </LinearGradient>
      </View>
    </Animated.View>
  );
}

DiceCard.startAnimation = undefined;

export function useDiceCardAnimation(
  onRollTrigger: (startAnimation: () => void) => void,
) {
  return null;
}

const styles = StyleSheet.create({
  cardShadow: {
    borderRadius: 28,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 30,
    elevation: 20,
  },
  card: {
    borderRadius: 28,
    borderWidth: 1.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    flex: 1,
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
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 16,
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
    fontSize: 20,
    fontFamily: 'Inter_600SemiBold',
    textAlign: 'center',
    lineHeight: 28,
  },
  tapHint: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    marginTop: 8,
  },
  rollingText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    textAlign: 'center',
    marginTop: 8,
  },
});
