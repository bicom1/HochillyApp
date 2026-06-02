/**
 * AdminOrderStatus.jsx — ADMIN FACING
 * ─────────────────────────────────────────────────────────────
 * PURPOSE:
 *   Admin uses this screen to update an order's status.
 *   When they tap a status button → Firestore doc updates →
 *   Customer's DeliveryTracker receives it LIVE within ~1 sec.
 *
 * HOW TO NAVIGATE HERE:
 *   router.push({
 *     pathname: "/admin/order-status",
 *     params: { orderId: "FIRESTORE_DOC_ID" }
 *   })
 */

import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../../config/firebaseConfig";
import { updateOrderStatus } from "../../utils/orderAdminService";
import { useRoleGuard } from "../../hooks/useRoleGuard";

// ─────────────────────────────────────────────────────────────
//  STATUS FLOW CONFIG
// ─────────────────────────────────────────────────────────────
const STATUS_FLOW = [
  {
    key: "pending",
    label: "Order Placed",
    icon: "receipt-outline",
    description: "Order received, awaiting confirmation",
    color: "#F97316",
    bgColor: "#FFF7ED",
  },
  {
    key: "confirmed",
    label: "Confirmed",
    icon: "checkmark-circle-outline",
    description: "Restaurant accepted the order",
    color: "#22C55E",
    bgColor: "#F0FDF4",
  },
  {
    key: "preparing",
    label: "Preparing",
    icon: "restaurant-outline",
    description: "Kitchen is preparing the food",
    color: "#F97316",
    bgColor: "#FFF7ED",
  },
  {
    key: "ready",
    label: "Ready for Pickup",
    icon: "bag-check-outline",
    description: "Food packed and ready for rider",
    color: "#3B82F6",
    bgColor: "#EFF6FF",
  },
  {
    key: "out_for_delivery",
    label: "Out for Delivery",
    icon: "bicycle-outline",
    description: "Rider picked up and heading to customer",
    color: "#A855F7",
    bgColor: "#FDF4FF",
  },
  {
    key: "delivered",
    label: "Delivered",
    icon: "home-outline",
    description: "Order successfully delivered",
    color: "#16A34A",
    bgColor: "#F0FDF4",
  },
];

const STATUS_INDEX_MAP = STATUS_FLOW.reduce((acc, s, i) => {
  acc[s.key] = i;
  return acc;
}, {});

// ─────────────────────────────────────────────────────────────
//  COMPONENT
// ─────────────────────────────────────────────────────────────
const AdminOrderStatus = () => {
  const router = useRouter();
  const { ready } = useRoleGuard("admin");

  // Support both "orderId" and "order" (full JSON) as params
  const { orderId: orderIdParam, order: orderParam } = useLocalSearchParams();

  // Resolve the order ID from whichever param was passed
  let resolvedOrderId = orderIdParam || null;
  if (!resolvedOrderId && orderParam) {
    try {
      const parsed = typeof orderParam === "string" ? JSON.parse(orderParam) : orderParam;
      resolvedOrderId =
        parsed?.id ||
        parsed?.orderId ||
        parsed?._id ||
        parsed?.docId ||
        null;
    } catch (e) {
      console.error("[AdminStatus] Failed to parse order param:", e);
    }
  }

  const [orderData,     setOrderData]     = useState(null);
  const [currentStatus, setCurrentStatus] = useState("pending");
  const [loading,       setLoading]       = useState(true);
  const [updating,      setUpdating]      = useState(false);
  const [error,         setError]         = useState(null);

  // ── Listen to the order in real time ──
  useEffect(() => {
    if (!resolvedOrderId) {
      setLoading(false);
      setError("No order ID provided. Navigate here with orderId param.");
      return;
    }

    const orderRef = doc(db, "orders", String(resolvedOrderId));

    const unsubscribe = onSnapshot(
      orderRef,
      (snapshot) => {
        setLoading(false);
        if (!snapshot.exists()) {
          setError("Order not found in Firestore.");
          return;
        }
        const data = { id: snapshot.id, ...snapshot.data() };
        setOrderData(data);
        setCurrentStatus(data.status || "pending");
        setError(null);
      },
      (err) => {
        setLoading(false);
        console.error("[AdminStatus] Error:", err.code);
        setError("Failed to load order: " + err.message);
      }
    );

    return () => unsubscribe();
  }, [resolvedOrderId]);

  // ── Update status in Firestore ──
  const updateStatus = async (newStatus) => {
    if (newStatus === currentStatus) return;

    if (newStatus === "cancelled") {
      Alert.alert(
        "Cancel Order",
        "Are you sure you want to cancel this order?",
        [
          { text: "No",  style: "cancel" },
          { text: "Yes, Cancel", style: "destructive",
            onPress: () => writeStatus("cancelled") },
        ]
      );
      return;
    }
    writeStatus(newStatus);
  };

  const writeStatus = async (newStatus) => {
    setUpdating(true);
    try {
      await updateOrderStatus(resolvedOrderId, newStatus);
    } catch (err) {
      console.error("[AdminStatus] Write error:", err);
      Alert.alert("Error", "Failed to update status: " + err.message);
    } finally {
      setUpdating(false);
    }
  };

  const currentIndex    = STATUS_INDEX_MAP[currentStatus] ?? 0;
  const currentStepInfo = STATUS_FLOW[currentIndex];

  if (!ready) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#CF2526" />
      </SafeAreaView>
    );
  }

  // ── Loading ──
  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#CF2526" />
        <Text className="text-gray-500 mt-3 text-sm">Loading order…</Text>
      </SafeAreaView>
    );
  }

  if (error || !orderData) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center px-10">
        <Ionicons name="alert-circle-outline" size={56} color="#CF2526" />
        <Text className="text-gray-600 mt-3 text-center text-sm leading-5">
          {error || "Order not found"}
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="mt-5 bg-[#CF2526] px-8 py-3 rounded-full"
        >
          <Text className="text-white font-bold">Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // ─────────────────────────────────────────────────────────────
  //  MAIN RENDER
  // ─────────────────────────────────────────────────────────────
  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >

        {/* ══════════ HEADER ══════════ */}
        <View className="flex-row items-center justify-between px-5 pt-4 pb-3 bg-white border-b border-gray-100">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-10 h-10 bg-gray-50 rounded-full items-center justify-center"
          >
            <Ionicons name="chevron-back" size={24} color="#000" />
          </TouchableOpacity>

          <View className="items-center">
            <Text className="text-lg font-bold text-black">Update Order</Text>
            <Text className="text-xs text-gray-400 mt-0.5">
              #{(orderData?.id || resolvedOrderId)?.slice(-8)?.toUpperCase()}
            </Text>
          </View>

          {updating
            ? <ActivityIndicator size="small" color="#CF2526" />
            : <View className="w-8" />
          }
        </View>

        {/* ══════════ CURRENT STATUS BANNER ══════════ */}
        <View
          className="mx-4 mt-4 rounded-2xl p-4 flex-row items-center"
          style={{ backgroundColor: currentStepInfo?.bgColor || "#FFF5F5" }}
        >
          <View
            className="w-12 h-12 rounded-full items-center justify-center mr-4"
            style={{ backgroundColor: (currentStepInfo?.color || "#CF2526") + "20" }}
          >
            <Ionicons
              name={currentStepInfo?.icon || "pulse-outline"}
              size={24}
              color={currentStepInfo?.color || "#CF2526"}
            />
          </View>
          <View className="flex-1">
            <Text className="text-xs text-gray-500 font-medium">CURRENT STATUS</Text>
            <Text
              className="text-lg font-bold mt-0.5"
              style={{ color: currentStepInfo?.color }}
            >
              {currentStepInfo?.label}
            </Text>
            <Text className="text-xs text-gray-500 mt-0.5">
              {currentStepInfo?.description}
            </Text>
          </View>
          <View className="items-center">
            <View className="w-2 h-2 rounded-full bg-green-500 mb-1" />
            <Text className="text-xs text-green-600 font-bold">LIVE</Text>
          </View>
        </View>

        {/* ══════════ ORDER SUMMARY ══════════ */}
        <View className="mx-4 mt-3 bg-white rounded-2xl p-4 border border-gray-100">
          <Text className="text-xs font-bold text-gray-500 tracking-wider mb-3">
            ORDER SUMMARY
          </Text>

          <View className="flex-row justify-between items-center mb-2">
            <Text className="text-sm text-gray-500">Customer</Text>
            <Text className="text-sm font-semibold text-gray-800">
              {orderData?.email || orderData?.userName || "N/A"}
            </Text>
          </View>

          {orderData?.address && (
            <View className="flex-row justify-between items-start mb-2">
              <Text className="text-sm text-gray-500">Address</Text>
              <Text
                className="text-sm font-semibold text-gray-800 text-right flex-1 ml-4"
                numberOfLines={2}
              >
                {orderData.address}
              </Text>
            </View>
          )}

          {orderData?.phoneNumber && (
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-sm text-gray-500">Phone</Text>
              <Text className="text-sm font-semibold text-gray-800">
                {orderData.phoneNumber}
              </Text>
            </View>
          )}

          {orderData?.items?.length > 0 && (
            <View className="mt-2 pt-2 border-t border-gray-100">
              <Text className="text-xs text-gray-400 mb-2">
                {orderData.items.length} item(s)
              </Text>
              {orderData.items.map((item, i) => (
                <View key={i} className="flex-row justify-between items-center py-1">
                  <Text className="text-sm text-gray-600 flex-1">
                    {item.quantity}× {item.name}
                  </Text>
                  <Text className="text-sm font-semibold text-gray-800">
                    Rs. {(item.price * item.quantity).toFixed(2)}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {orderData?.totalAmount != null && (
            <View className="flex-row justify-between items-center mt-3 pt-3 border-t border-gray-100">
              <Text className="text-sm font-bold text-gray-700">Total</Text>
              <Text className="text-base font-bold text-[#CF2526]">
                Rs. {Number(orderData.totalAmount).toFixed(2)}
              </Text>
            </View>
          )}
        </View>

        {/* ══════════ STATUS UPDATE BUTTONS ══════════ */}
        <View className="mx-4 mt-3 bg-white rounded-2xl p-4 border border-gray-100">
          <Text className="text-xs font-bold text-gray-500 tracking-wider mb-2">
            UPDATE ORDER STATUS
          </Text>
          <Text className="text-xs text-gray-400 mb-4 leading-4">
            Tap a status to update. Customer sees the change live within seconds.
          </Text>

          {STATUS_FLOW.map((status, index) => {
            const isCurrent   = status.key === currentStatus;
            const isCompleted = index < currentIndex;
            const isNext      = index === currentIndex + 1;
            const isDisabled  = isCompleted || currentStatus === "cancelled" || currentStatus === "delivered";

            return (
              <TouchableOpacity
                key={status.key}
                onPress={() => !isDisabled && updateStatus(status.key)}
                disabled={isDisabled || updating}
                className="flex-row items-center p-4 rounded-xl mb-2"
                style={{
                  backgroundColor: isCurrent
                    ? status.bgColor
                    : isCompleted
                    ? "#F9FAFB"
                    : "#FFFFFF",
                  borderWidth: 1.5,
                  borderColor: isCurrent
                    ? status.color
                    : isNext
                    ? status.color + "60"
                    : "#E5E7EB",
                  opacity: isDisabled ? 0.5 : 1,
                }}
                activeOpacity={0.7}
              >
                <View
                  className="w-8 h-8 rounded-full items-center justify-center mr-3"
                  style={{
                    backgroundColor: isCurrent || isCompleted
                      ? status.color
                      : "#F3F4F6",
                  }}
                >
                  {isCompleted ? (
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  ) : (
                    <Text
                      className="text-xs font-bold"
                      style={{ color: isCurrent ? "#FFFFFF" : "#9CA3AF" }}
                    >
                      {index + 1}
                    </Text>
                  )}
                </View>

                <View className="flex-1">
                  <Text
                    className="text-sm font-bold"
                    style={{
                      color: isCurrent
                        ? status.color
                        : isCompleted
                        ? "#9CA3AF"
                        : "#374151",
                    }}
                  >
                    {status.label}
                    {isNext && (
                      <Text style={{ color: status.color }}> ← Next</Text>
                    )}
                  </Text>
                  <Text className="text-xs text-gray-400 mt-0.5">
                    {status.description}
                  </Text>
                </View>

                {isCurrent ? (
                  <View
                    className="px-2 py-1 rounded-full"
                    style={{ backgroundColor: status.color + "20" }}
                  >
                    <Text className="text-xs font-bold" style={{ color: status.color }}>
                      ACTIVE
                    </Text>
                  </View>
                ) : isCompleted ? (
                  <Ionicons name="checkmark-circle" size={20} color="#9CA3AF" />
                ) : isNext ? (
                  <Ionicons name="arrow-forward-circle-outline" size={20} color={status.color} />
                ) : (
                  <Ionicons name="lock-closed-outline" size={16} color="#D1D5DB" />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ══════════ CANCEL BUTTON ══════════ */}
        {currentStatus !== "delivered" && currentStatus !== "cancelled" && (
          <View className="mx-4 mt-2">
            <TouchableOpacity
              onPress={() => updateStatus("cancelled")}
              disabled={updating}
              className="flex-row items-center justify-center py-4 rounded-xl border-2 border-red-200 bg-red-50"
              activeOpacity={0.7}
            >
              <Ionicons name="close-circle-outline" size={20} color="#CF2526" />
              <Text className="ml-2 text-sm font-bold text-[#CF2526]">
                Cancel This Order
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Info note */}
        <View className="mx-4 mt-4 p-3 bg-blue-50 rounded-xl border border-blue-100">
          <View className="flex-row items-center mb-1">
            <Ionicons name="information-circle-outline" size={15} color="#3B82F6" />
            <Text className="text-xs font-bold text-blue-600 ml-1">HOW THIS WORKS</Text>
          </View>
          <Text className="text-xs text-blue-500 leading-4">
            Tapping any status above instantly writes to Firestore.
            The customer's app is listening in real-time and will
            show the new status within 1 second automatically.
          </Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

export default AdminOrderStatus;