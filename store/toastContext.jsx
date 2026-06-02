import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { Animated, Text, View, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { registerToast, unregisterToast } from "../utils/toastBridge";

const ToastContext = createContext(null);

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
};

const TOAST_META = {
  success: {
    icon: "checkmark-circle",
    accent: "#16A34A",
    bg: "#FFFFFF",
    title: "Success",
  },
  error: {
    icon: "alert-circle",
    accent: "#CF2526",
    bg: "#FFFFFF",
    title: "Error",
  },
  info: {
    icon: "information-circle",
    accent: "#2563EB",
    bg: "#FFFFFF",
    title: "Notice",
  },
};

const ToastItem = ({ message, type, onHide }) => {
  const meta = TOAST_META[type] || TOAST_META.info;
  const translateX = useRef(new Animated.Value(120)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(translateX, {
        toValue: 0,
        useNativeDriver: true,
        tension: 68,
        friction: 11,
      }),
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(translateX, { toValue: 120, duration: 220, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start(() => onHide());
    }, 3200);

    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View
      style={[
        styles.toast,
        {
          backgroundColor: meta.bg,
          borderLeftColor: meta.accent,
          opacity,
          transform: [{ translateX }],
        },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: `${meta.accent}18` }]}>
        <Ionicons name={meta.icon} size={22} color={meta.accent} />
      </View>
      <View style={styles.textWrap}>
        <Text style={[styles.title, { color: meta.accent }]}>{meta.title}</Text>
        <Text style={styles.message} numberOfLines={3}>
          {message}
        </Text>
      </View>
    </Animated.View>
  );
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const show = useCallback((message, type = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
  }, []);

  const hide = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    registerToast(show);
    return () => unregisterToast();
  }, [show]);

  const value = {
    showToast: show,
    showSuccess: (msg) => show(msg, "success"),
    showError: (msg) => show(msg, "error"),
    showInfo: (msg) => show(msg, "info"),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <View style={styles.container} pointerEvents="box-none">
        {toasts.map((t) => (
          <ToastItem
            key={t.id}
            message={t.message}
            type={t.type}
            onHide={() => hide(t.id)}
          />
        ))}
      </View>
    </ToastContext.Provider>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: Platform.OS === "ios" ? 52 : 42,
    right: 12,
    left: 12,
    zIndex: 9999,
    alignItems: "flex-end",
  },
  toast: {
    width: "100%",
    maxWidth: 360,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    marginBottom: 10,
    borderLeftWidth: 4,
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
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 2,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  message: {
    fontSize: 14,
    color: "#374151",
    fontWeight: "500",
    lineHeight: 19,
  },
});
