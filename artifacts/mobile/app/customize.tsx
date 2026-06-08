import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Challenge } from '@/constants/challenges';
import { THEME_COLORS, ThemeKey } from '@/constants/themeColors';
import { useGame } from '@/context/GameContext';

export default function CustomizeScreen() {
  const insets = useSafeAreaInsets();
  const { theme, challenges, addCustomChallenge, removeCustomChallenge } = useGame();
  const tc = THEME_COLORS[theme];

  const [newText, setNewText] = useState('');
  const [selectedTheme, setSelectedTheme] = useState<ThemeKey>(theme);
  const [isAdding, setIsAdding] = useState(false);

  const filteredChallenges = challenges.filter((c) => c.theme === selectedTheme);

  const handleAdd = async () => {
    const trimmed = newText.trim();
    if (!trimmed || trimmed.length < 5) {
      Alert.alert('Too short', 'Please enter at least 5 characters.');
      return;
    }
    if (trimmed.length > 120) {
      Alert.alert('Too long', 'Keep it under 120 characters.');
      return;
    }
    setIsAdding(true);
    await addCustomChallenge(trimmed, selectedTheme);
    setNewText('');
    setIsAdding(false);
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleRemove = (c: Challenge) => {
    if (!c.isCustom) return;
    if (Platform.OS !== 'web') {
      Alert.alert('Remove Challenge', `"${c.text}"`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await removeCustomChallenge(c.id);
            if (Platform.OS !== 'web') {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
          },
        },
      ]);
    } else {
      removeCustomChallenge(c.id);
    }
  };

  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: tc.background }]}>
      {/* Theme filter */}
      <View style={[styles.themeFilter, { borderBottomColor: tc.divider }]}>
        <TouchableOpacity
          onPress={() => setSelectedTheme('funny')}
          style={[
            styles.filterPill,
            selectedTheme === 'funny'
              ? { backgroundColor: THEME_COLORS.funny.pillActive, borderColor: THEME_COLORS.funny.pillActive }
              : { backgroundColor: THEME_COLORS.funny.pillInactiveBg, borderColor: THEME_COLORS.funny.pillInactiveBorder },
          ]}
          activeOpacity={0.75}
        >
          <MaterialCommunityIcons
            name="emoticon-lol"
            size={15}
            color={selectedTheme === 'funny' ? '#fff' : THEME_COLORS.funny.primary}
          />
          <Text
            style={[
              styles.filterPillText,
              { color: selectedTheme === 'funny' ? '#fff' : THEME_COLORS.funny.primary },
            ]}
          >
            Funny
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setSelectedTheme('spicy')}
          style={[
            styles.filterPill,
            selectedTheme === 'spicy'
              ? { backgroundColor: THEME_COLORS.spicy.pillActive, borderColor: THEME_COLORS.spicy.pillActive }
              : { backgroundColor: THEME_COLORS.spicy.pillInactiveBg, borderColor: THEME_COLORS.spicy.pillInactiveBorder },
          ]}
          activeOpacity={0.75}
        >
          <MaterialCommunityIcons
            name="fire"
            size={15}
            color={selectedTheme === 'spicy' ? '#fff' : THEME_COLORS.spicy.primary}
          />
          <Text
            style={[
              styles.filterPillText,
              { color: selectedTheme === 'spicy' ? '#fff' : THEME_COLORS.spicy.primary },
            ]}
          >
            Spicy
          </Text>
        </TouchableOpacity>
      </View>

      {/* Add new challenge */}
      <View style={[styles.addSection, { borderBottomColor: tc.divider }]}>
        <Text style={[styles.addLabel, { color: tc.textMuted }]}>Add a custom challenge</Text>
        <View style={styles.addRow}>
          <TextInput
            style={[
              styles.input,
              {
                color: tc.text,
                borderColor: tc.cardBorder,
                backgroundColor: tc.cardGradient[1],
              },
            ]}
            placeholder="Type your challenge..."
            placeholderTextColor={tc.textMuted}
            value={newText}
            onChangeText={setNewText}
            multiline
            maxLength={120}
            returnKeyType="done"
            blurOnSubmit
          />
          <Pressable
            onPress={handleAdd}
            disabled={isAdding || newText.trim().length < 5}
            style={({ pressed }) => [
              styles.addButtonShadow,
              { shadowColor: THEME_COLORS[selectedTheme].buttonGlow },
              pressed && { opacity: 0.8 },
            ]}
          >
            <LinearGradient
              colors={
                newText.trim().length < 5
                  ? (['#333', '#444'] as string[])
                  : THEME_COLORS[selectedTheme].buttonGradient
              }
              style={styles.addButton}
            >
              <MaterialCommunityIcons name="plus" size={22} color="#fff" />
            </LinearGradient>
          </Pressable>
        </View>
        <Text style={[styles.charCount, { color: tc.textMuted }]}>
          {newText.length}/120
        </Text>
      </View>

      {/* Challenge list */}
      <FlatList
        data={filteredChallenges}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomPad + 16 }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="dice-multiple" size={40} color={tc.textMuted} />
            <Text style={[styles.emptyText, { color: tc.textMuted }]}>No challenges yet</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.challengeItem,
              {
                backgroundColor: item.isCustom ? tc.cardGradient[0] + 'CC' : 'transparent',
                borderColor: item.isCustom ? tc.cardBorder : tc.divider,
              },
            ]}
          >
            <View style={styles.challengeItemLeft}>
              {item.isCustom && (
                <View
                  style={[
                    styles.customBadge,
                    { backgroundColor: tc.primary + '25', borderColor: tc.primary + '50' },
                  ]}
                >
                  <Text style={[styles.customBadgeText, { color: tc.primary }]}>CUSTOM</Text>
                </View>
              )}
              <Text style={[styles.challengeItemText, { color: tc.text }]}>{item.text}</Text>
            </View>
            {item.isCustom && (
              <TouchableOpacity
                onPress={() => handleRemove(item)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.deleteBtn}
              >
                <MaterialCommunityIcons name="trash-can-outline" size={18} color="#ef4444" />
              </TouchableOpacity>
            )}
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  themeFilter: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 40,
    borderWidth: 1.5,
  },
  filterPillText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  addSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    gap: 10,
  },
  addLabel: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  addRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    minHeight: 50,
    maxHeight: 90,
  },
  addButtonShadow: {
    borderRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  addButton: {
    width: 50,
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  charCount: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    textAlign: 'right',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  challengeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  challengeItemLeft: {
    flex: 1,
    gap: 4,
  },
  customBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  customBadgeText: {
    fontSize: 9,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1.5,
  },
  challengeItemText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    lineHeight: 20,
  },
  deleteBtn: {
    padding: 4,
  },
  emptyState: {
    alignItems: 'center',
    gap: 12,
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
});
