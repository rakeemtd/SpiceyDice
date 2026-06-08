import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PurchasesPackage } from "react-native-purchases";

import { THEME_COLORS } from "@/constants/themeColors";
import { useGame } from "@/context/GameContext";
import { useSubscription, isNativeAvailable } from "@/lib/revenuecat";

const FEATURES = [
  { icon: "fire", text: "Unlimited Spicy 18+ challenges" },
  { icon: "emoticon-lol", text: "All 30 Funny challenges" },
  { icon: "pencil-plus", text: "Add unlimited custom challenges" },
  { icon: "dice-multiple", text: "Roll as many times as you want" },
  { icon: "account-group", text: "Perfect for any group size" },
];

const TIER_INFO: Record<string, { label: string; badge?: string; color: string }> = {
  "$rc_weekly": { label: "Weekly", color: "#FF6B9D" },
  "$rc_monthly": { label: "Monthly", badge: "Most Popular", color: "#7C4DFF" },
  "$rc_annual": { label: "Annual", badge: "Best Value", color: "#FF6D00" },
};

const MOCK_PLANS = [
  { id: "$rc_weekly", label: "Weekly", price: "€0.99 / week", color: "#FF6B9D" },
  { id: "$rc_monthly", label: "Monthly", price: "€4.99 / month", badge: "Most Popular", color: "#7C4DFF" },
  { id: "$rc_annual", label: "Annual", price: "€9.99 / year", badge: "Best Value", color: "#FF6D00" },
];

function ConfirmModal({
  visible,
  pkg,
  onConfirm,
  onCancel,
  isPurchasing,
}: {
  visible: boolean;
  pkg: PurchasesPackage | null;
  onConfirm: () => void;
  onCancel: () => void;
  isPurchasing: boolean;
}) {
  if (!pkg) return null;
  const tierKey = pkg.packageType === "WEEKLY" ? "$rc_weekly" : pkg.packageType === "MONTHLY" ? "$rc_monthly" : "$rc_annual";
  const info = TIER_INFO[pkg.identifier] ?? TIER_INFO[tierKey] ?? { label: pkg.product.title, color: "#7C4DFF" };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Confirm Purchase</Text>
          <Text style={styles.modalBody}>
            You're about to unlock{" "}
            <Text style={[styles.modalHighlight, { color: info.color }]}>Premium</Text> with the{" "}
            <Text style={[styles.modalHighlight, { color: info.color }]}>{info.label}</Text> plan
            for <Text style={styles.modalHighlight}>{pkg.product.priceString}</Text>.
          </Text>
          <Text style={styles.modalNote}>
            This uses RevenueCat's Test Store — no real charge will occur.
          </Text>
          <View style={styles.modalButtons}>
            <TouchableOpacity
              onPress={onCancel}
              style={[styles.modalBtn, styles.modalBtnCancel]}
              disabled={isPurchasing}
            >
              <Text style={styles.modalBtnCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onConfirm}
              style={[styles.modalBtn, { backgroundColor: info.color }]}
              disabled={isPurchasing}
            >
              {isPurchasing ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.modalBtnConfirmText}>Confirm</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function SimulateConfirmModal({
  visible,
  planId,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  planId: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!planId) return null;
  const plan = MOCK_PLANS.find((p) => p.id === planId);
  if (!plan) return null;
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Confirm Purchase</Text>
          <Text style={styles.modalBody}>
            You're about to unlock{" "}
            <Text style={[styles.modalHighlight, { color: plan.color }]}>Premium</Text> with the{" "}
            <Text style={[styles.modalHighlight, { color: plan.color }]}>{plan.label}</Text> plan
            for <Text style={styles.modalHighlight}>{plan.price}</Text>.
          </Text>
          <Text style={styles.modalNote}>
            Preview mode — no real charge. On device this uses the real store.
          </Text>
          <View style={styles.modalButtons}>
            <TouchableOpacity
              onPress={onCancel}
              style={[styles.modalBtn, styles.modalBtnCancel]}
            >
              <Text style={styles.modalBtnCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onConfirm}
              style={[styles.modalBtn, { backgroundColor: plan.color }]}
            >
              <Text style={styles.modalBtnConfirmText}>Confirm</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function PaywallScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useGame();
  const tc = THEME_COLORS[theme];
  const { offerings, isLoading, purchase, isPurchasing, restore, isRestoring, simulatePurchase } = useSubscription();
  const [selectedPkg, setSelectedPkg] = useState<PurchasesPackage | null>(null);
  const [selectedMockId, setSelectedMockId] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showSimulateConfirm, setShowSimulateConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const packages = offerings?.current?.availablePackages ?? [];
  const showMock = !isNativeAvailable;

  const handleSelect = (pkg: PurchasesPackage) => {
    setSelectedPkg(pkg);
    setErrorMsg(null);
  };

  const handleMockSelect = (id: string) => {
    setSelectedMockId(id);
    setErrorMsg(null);
  };

  const handlePurchasePress = () => {
    if (showMock) {
      if (!selectedMockId) return;
      setShowSimulateConfirm(true);
    } else {
      if (!selectedPkg) return;
      setShowConfirm(true);
    }
  };

  const handleConfirm = async () => {
    if (!selectedPkg) return;
    setErrorMsg(null);
    try {
      await purchase(selectedPkg);
      setShowConfirm(false);
      router.back();
    } catch (e: any) {
      setShowConfirm(false);
      if (e?.userCancelled) return;
      setErrorMsg(e?.message ?? "Purchase failed. Please try again.");
    }
  };

  const handleSimulateConfirm = () => {
    setShowSimulateConfirm(false);
    simulatePurchase();
    router.back();
  };

  const handleRestore = async () => {
    try {
      await restore();
    } catch (e: any) {
      setErrorMsg(e?.message ?? "Restore failed.");
    }
  };

  const getTierInfo = (pkg: PurchasesPackage) => {
    return TIER_INFO[pkg.identifier] ?? { label: pkg.product.title, color: "#7C4DFF" };
  };

  const isCtaEnabled = showMock ? !!selectedMockId : !!selectedPkg;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: "#04001a" }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <LinearGradient
          colors={["#2a0050", "#0d0030", "#04001a"]}
          style={styles.heroGradient}
        >
          <View style={[styles.iconCircle, { borderColor: tc.primary }]}>
            <MaterialCommunityIcons name="crown" size={44} color="#FFD700" />
          </View>
          <Text style={styles.heroTitle}>Go Premium</Text>
          <Text style={styles.heroSub}>
            Unlock every challenge, every theme, and the full experience — for your whole group.
          </Text>
        </LinearGradient>

        {/* Preview mode banner */}
        {showMock && (
          <View style={styles.previewBanner}>
            <MaterialCommunityIcons name="information-outline" size={15} color="#a78bfa" />
            <Text style={styles.previewBannerText}>
              Preview mode — select a plan and confirm to unlock for this session.
            </Text>
          </View>
        )}

        {/* Features */}
        <View style={styles.featuresCard}>
          {FEATURES.map((f, i) => (
            <View key={i} style={styles.featureRow}>
              <View style={[styles.featureIcon, { backgroundColor: tc.primary + "25" }]}>
                <MaterialCommunityIcons
                  name={f.icon as any}
                  size={18}
                  color={tc.primary}
                />
              </View>
              <Text style={styles.featureText}>{f.text}</Text>
            </View>
          ))}
        </View>

        {/* Pricing Tiers */}
        <Text style={styles.sectionLabel}>Choose your plan</Text>

        {/* Native plans */}
        {!showMock && (
          isLoading ? (
            <ActivityIndicator color={tc.primary} size="large" style={{ marginVertical: 32 }} />
          ) : packages.length === 0 ? (
            <Text style={styles.emptyText}>No plans available at the moment.</Text>
          ) : (
            <View style={styles.tiersContainer}>
              {packages.map((pkg) => {
                const info = getTierInfo(pkg);
                const isSelected = selectedPkg?.identifier === pkg.identifier;
                return (
                  <Pressable
                    key={pkg.identifier}
                    onPress={() => handleSelect(pkg)}
                    style={({ pressed }) => [
                      styles.tierCard,
                      {
                        borderColor: isSelected ? info.color : "rgba(255,255,255,0.1)",
                        backgroundColor: isSelected ? info.color + "18" : "rgba(255,255,255,0.04)",
                        transform: [{ scale: pressed ? 0.98 : 1 }],
                      },
                    ]}
                  >
                    <View style={styles.tierLeft}>
                      <View style={styles.tierLabelRow}>
                        <Text style={[styles.tierName, { color: isSelected ? info.color : "#fff" }]}>
                          {info.label}
                        </Text>
                        {info.badge && (
                          <View style={[styles.badge, { backgroundColor: info.color }]}>
                            <Text style={styles.badgeText}>{info.badge}</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.tierProductName}>{pkg.product.title}</Text>
                    </View>
                    <View style={styles.tierRight}>
                      <Text style={[styles.tierPrice, { color: isSelected ? info.color : "#fff" }]}>
                        {pkg.product.priceString}
                      </Text>
                      <View
                        style={[
                          styles.radioCircle,
                          {
                            borderColor: isSelected ? info.color : "rgba(255,255,255,0.3)",
                            backgroundColor: isSelected ? info.color : "transparent",
                          },
                        ]}
                      >
                        {isSelected && <MaterialCommunityIcons name="check" size={12} color="#fff" />}
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )
        )}

        {/* Mock plans for preview/web */}
        {showMock && (
          <View style={styles.tiersContainer}>
            {MOCK_PLANS.map((plan) => {
              const isSelected = selectedMockId === plan.id;
              return (
                <Pressable
                  key={plan.id}
                  onPress={() => handleMockSelect(plan.id)}
                  style={({ pressed }) => [
                    styles.tierCard,
                    {
                      borderColor: isSelected ? plan.color : "rgba(255,255,255,0.1)",
                      backgroundColor: isSelected ? plan.color + "18" : "rgba(255,255,255,0.04)",
                      transform: [{ scale: pressed ? 0.98 : 1 }],
                    },
                  ]}
                >
                  <View style={styles.tierLeft}>
                    <View style={styles.tierLabelRow}>
                      <Text style={[styles.tierName, { color: isSelected ? plan.color : "#fff" }]}>
                        {plan.label}
                      </Text>
                      {plan.badge && (
                        <View style={[styles.badge, { backgroundColor: plan.color }]}>
                          <Text style={styles.badgeText}>{plan.badge}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <View style={styles.tierRight}>
                    <Text style={[styles.tierPrice, { color: isSelected ? plan.color : "#fff" }]}>
                      {plan.price}
                    </Text>
                    <View
                      style={[
                        styles.radioCircle,
                        {
                          borderColor: isSelected ? plan.color : "rgba(255,255,255,0.3)",
                          backgroundColor: isSelected ? plan.color : "transparent",
                        },
                      ]}
                    >
                      {isSelected && <MaterialCommunityIcons name="check" size={12} color="#fff" />}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {errorMsg && (
          <View style={styles.errorBox}>
            <MaterialCommunityIcons name="alert-circle" size={16} color="#ef4444" />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        {/* CTA Button */}
        <Pressable
          onPress={handlePurchasePress}
          disabled={!isCtaEnabled || isPurchasing || isLoading}
          style={({ pressed }) => [
            styles.ctaShadow,
            { shadowColor: isCtaEnabled ? tc.buttonGlow : "transparent" },
            pressed && { opacity: 0.85 },
          ]}
        >
          <LinearGradient
            colors={isCtaEnabled ? tc.buttonGradient : ["#333", "#444"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaButton}
          >
            <MaterialCommunityIcons name="crown" size={20} color="#FFD700" />
            <Text style={styles.ctaText}>
              {isPurchasing ? "Processing..." : "Unlock Premium"}
            </Text>
          </LinearGradient>
        </Pressable>

        {/* Restore (native only) */}
        {!showMock && (
          <TouchableOpacity
            onPress={handleRestore}
            disabled={isRestoring}
            style={styles.restoreBtn}
          >
            <Text style={styles.restoreText}>
              {isRestoring ? "Restoring..." : "Restore Purchases"}
            </Text>
          </TouchableOpacity>
        )}

        <Text style={styles.legalText}>
          {showMock
            ? "On a real device, payment is charged to your account via the App Store or Google Play."
            : "Payment will be charged to your account. Subscriptions renew automatically unless cancelled at least 24 hours before the end of the period."}
        </Text>
      </ScrollView>

      {/* Native confirm modal */}
      <ConfirmModal
        visible={showConfirm}
        pkg={selectedPkg}
        onConfirm={handleConfirm}
        onCancel={() => setShowConfirm(false)}
        isPurchasing={isPurchasing}
      />

      {/* Preview simulate confirm modal */}
      <SimulateConfirmModal
        visible={showSimulateConfirm}
        planId={selectedMockId}
        onConfirm={handleSimulateConfirm}
        onCancel={() => setShowSimulateConfirm(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 0 },
  heroGradient: {
    alignItems: "center",
    paddingTop: 32,
    paddingBottom: 32,
    paddingHorizontal: 24,
    gap: 12,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,215,0,0.1)",
    marginBottom: 4,
  },
  heroTitle: {
    fontSize: 30,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  heroSub: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "rgba(180, 160, 255, 0.8)",
    textAlign: "center",
    lineHeight: 22,
  },
  previewBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 20,
    marginTop: 4,
    marginBottom: 8,
    backgroundColor: "rgba(124,77,255,0.12)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(124,77,255,0.25)",
    padding: 10,
  },
  previewBannerText: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#a78bfa",
    lineHeight: 17,
  },
  featuresCard: {
    marginHorizontal: 20,
    marginBottom: 24,
    marginTop: 8,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 16,
    gap: 12,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  featureIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: "#FFFFFF",
    flex: 1,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(180,160,255,0.6)",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    marginHorizontal: 20,
    marginBottom: 12,
  },
  tiersContainer: {
    marginHorizontal: 20,
    gap: 10,
    marginBottom: 24,
  },
  tierCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 16,
  },
  tierLeft: { flex: 1, gap: 4 },
  tierLabelRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  tierName: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    letterSpacing: 0.5,
  },
  tierProductName: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.45)",
  },
  tierRight: { alignItems: "flex-end", gap: 6 },
  tierPrice: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 12,
    backgroundColor: "rgba(239,68,68,0.1)",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.25)",
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "#ef4444",
  },
  ctaShadow: {
    borderRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.55,
    shadowRadius: 18,
    elevation: 12,
    marginHorizontal: 20,
    marginBottom: 14,
  },
  ctaButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
    borderRadius: 18,
  },
  ctaText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.2,
  },
  restoreBtn: {
    alignItems: "center",
    paddingVertical: 10,
    marginBottom: 16,
  },
  restoreText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: "rgba(180,160,255,0.6)",
  },
  legalText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.25)",
    textAlign: "center",
    marginHorizontal: 24,
    lineHeight: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.4)",
    textAlign: "center",
    marginVertical: 32,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    backgroundColor: "#12003a",
    borderRadius: 20,
    padding: 24,
    width: "100%",
    maxWidth: 380,
    borderWidth: 1,
    borderColor: "rgba(124,77,255,0.3)",
    gap: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    textAlign: "center",
  },
  modalBody: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)",
    textAlign: "center",
    lineHeight: 22,
  },
  modalHighlight: {
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  modalNote: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.4)",
    textAlign: "center",
    fontStyle: "italic",
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  modalBtnCancel: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  modalBtnCancelText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(255,255,255,0.7)",
  },
  modalBtnConfirmText: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
});
