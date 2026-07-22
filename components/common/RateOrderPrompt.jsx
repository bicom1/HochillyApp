import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

/**
 * Dismissible rate/feedback prompt after placing an order.
 * Auto-hides after autoHideMs unless user interacts.
 */
export default function RateOrderPrompt({
  visible,
  onRate,
  onDismiss,
  autoHideMs = 12000,
  title = "How was your experience?",
  subtitle = "Rate your order or leave feedback — optional",
}) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;

    Animated.spring(anim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 70,
      friction: 12,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(anim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start(() => onDismiss?.());
    }, autoHideMs);

    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.wrap,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [40, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.card}>
        <View style={styles.iconWrap}>
          <Ionicons name="star" size={22} color="#CF2526" />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.rateBtn} onPress={onRate} activeOpacity={0.85}>
              <Text style={styles.rateTxt}>Rate order</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.laterBtn} onPress={onDismiss} activeOpacity={0.85}>
              <Text style={styles.laterTxt}>Maybe later</Text>
            </TouchableOpacity>
          </View>
        </View>
        <TouchableOpacity onPress={onDismiss} hitSlop={10} style={styles.close}>
          <Ionicons name="close" size={18} color="#9CA3AF" />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 24,
    zIndex: 100,
  },
  card: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#FEE2E2",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  textWrap: { flex: 1, paddingRight: 8 },
  title: { fontSize: 15, fontWeight: "700", color: "#111827" },
  subtitle: { fontSize: 12, color: "#6B7280", marginTop: 2, marginBottom: 10 },
  actions: { flexDirection: "row", gap: 8 },
  rateBtn: {
    backgroundColor: "#CF2526",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  rateTxt: { color: "#fff", fontWeight: "700", fontSize: 13 },
  laterBtn: {
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  laterTxt: { color: "#374151", fontWeight: "600", fontSize: 13 },
  close: { padding: 2 },
});
