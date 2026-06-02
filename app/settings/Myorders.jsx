import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { fetchUserOrders } from "../../utils/orderService";
import { getOrderItemImage } from "../../utils/cartHelpers";

const formatDateTime = (iso) => {
  if (!iso) return { date: "—", time: "—" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "—", time: "—" };
  return {
    date: d.toLocaleDateString("en-PK", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    time: d.toLocaleTimeString("en-PK", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
};

const statusStyle = (status) => {
  const s = (status || "pending").toLowerCase();
  if (s === "delivered") return { color: "#16A34A", bg: "#DCFCE7", label: "Delivered" };
  if (s === "cancelled") return { color: "#DC2626", bg: "#FEE2E2", label: "Cancelled" };
  if (s === "preparing" || s === "cooking")
    return { color: "#D97706", bg: "#FEF3C7", label: "Preparing" };
  if (s === "on_the_way" || s === "out_for_delivery")
    return { color: "#2563EB", bg: "#DBEAFE", label: "On the way" };
  return { color: "#CF2526", bg: "#FEE2E2", label: "Pending" };
};

const MyOrders = () => {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const list = await fetchUserOrders();
      setOrders(list);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const openOrder = (order) => {
    const status = (order.status || order.deliveryStatus || "").toLowerCase();
    if (status === "delivered") {
      router.push({
        pathname: "/settings/receipt",
        params: { orderId: order.id },
      });
    } else if (status === "confirmed") {
      Alert.alert(
        "Order confirmed",
        "Tracking will be available once the order is on the way."
      );
    } else {
      router.push({
        pathname: "/settings/DeliveryTracker",
        params: { orderId: order.id },
      });
    }
  };

  const renderOrderItems = (items) => {
    if (!items?.length) {
      return (
        <Text className="text-gray-400 text-sm py-2">No item details</Text>
      );
    }

    return items.map((item, idx) => {
      const qty = item.quantity || 1;
      const price = parseFloat(item.price) || 0;
      return (
        <View
          key={`${item.id || idx}_${idx}`}
          className="flex-row items-center py-2 border-t border-gray-50"
        >
          <Image
            source={getOrderItemImage(item)}
            className="w-12 h-12 rounded-lg"
            resizeMode="cover"
          />
          <View className="flex-1 ml-3">
            <Text className="text-gray-900 font-semibold text-sm" numberOfLines={1}>
              {item.name}
            </Text>
            <Text className="text-gray-500 text-xs mt-0.5">
              Qty {qty} × Rs. {price.toFixed(0)}
            </Text>
          </View>
          <Text className="text-[#CF2526] font-bold text-sm">
            Rs. {(price * qty).toFixed(0)}
          </Text>
        </View>
      );
    });
  };

  const renderOrderCard = (order) => {
    const { date, time } = formatDateTime(order.createdAt);
    const st = statusStyle(order.status || order.deliveryStatus);
    const rawStatus = (order.status || order.deliveryStatus || "").toLowerCase();
    const items = order.items || [];
    const itemCount = items.reduce((n, i) => n + (i.quantity || 1), 0);

    return (
      <TouchableOpacity
        key={order.id}
        onPress={() => openOrder(order)}
        activeOpacity={0.85}
        className="bg-white mx-4 mb-4 rounded-2xl overflow-hidden border border-gray-100"
        style={{
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
          elevation: 3,
        }}
      >
        <View className="px-4 pt-4 pb-2 flex-row justify-between items-start">
          <View className="flex-1 pr-2">
            <Text className="text-gray-900 font-bold text-base">
              {order.orderNumber || `#${order.id?.slice(-8).toUpperCase()}`}
            </Text>
            <View className="flex-row items-center mt-1">
              <Ionicons name="calendar-outline" size={14} color="#6B7280" />
              <Text className="text-gray-500 text-xs ml-1">{date}</Text>
            </View>
            <View className="flex-row items-center mt-0.5">
              <Ionicons name="time-outline" size={14} color="#6B7280" />
              <Text className="text-gray-500 text-xs ml-1">{time}</Text>
            </View>
          </View>
          <View
            className="px-3 py-1 rounded-full"
            style={{ backgroundColor: st.bg }}
          >
            <Text className="text-xs font-bold uppercase" style={{ color: st.color }}>
              {st.label}
            </Text>
          </View>
        </View>

        <View className="px-4 pb-1">
          <View className="flex-row items-center flex-wrap gap-2">
            <View className="flex-row items-center bg-gray-50 px-2 py-1 rounded-md">
              <Ionicons
                name={order.deliveryType === "pickup" ? "storefront-outline" : "bicycle-outline"}
                size={14}
                color="#6B7280"
              />
              <Text className="text-gray-600 text-xs ml-1 capitalize">
                {order.deliveryType || "delivery"}
              </Text>
            </View>
            <Text className="text-gray-500 text-xs">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </Text>
            {order.paymentMethod ? (
              <Text className="text-gray-400 text-xs">· {order.paymentMethod}</Text>
            ) : null}
          </View>
        </View>

        <View className="px-4 pb-2">{renderOrderItems(items)}</View>

        <View className="px-4 py-3 bg-gray-50 flex-row justify-between items-center border-t border-gray-100">
          <Text className="text-gray-600 font-medium">Total paid</Text>
          <Text className="text-[#CF2526] font-bold text-lg">
            Rs. {Number(order.totalAmount || 0).toFixed(0)}
          </Text>
        </View>

        {rawStatus !== "confirmed" ? (
          <View className="px-4 pb-3 flex-row items-center justify-end">
            <Text className="text-[#CF2526] text-sm font-semibold mr-1">
              {st.label === "Delivered" ? "View receipt" : "Track order"}
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#CF2526" />
          </View>
        ) : null}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F5F5F5]">
      <View className="px-4 py-4 bg-white border-b border-gray-100 flex-row items-center">
        <TouchableOpacity
          onPress={() => router.back()}
          className="bg-gray-100 p-2 rounded-full mr-3"
        >
          <Ionicons name="chevron-back" size={22} color="#000" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-black text-xl font-bold">My Orders</Text>
          <Text className="text-gray-500 text-xs mt-0.5">
            {orders.length} {orders.length === 1 ? "order" : "orders"}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#CF2526"]}
            tintColor="#CF2526"
          />
        }
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 32 }}
      >
        {loading && !refreshing ? (
          <View className="items-center mt-24">
            <ActivityIndicator size="large" color="#CF2526" />
            <Text className="text-gray-500 mt-4">Loading your orders...</Text>
          </View>
        ) : orders.length === 0 ? (
          <View className="items-center mt-24 px-8">
            <View className="bg-white p-6 rounded-full mb-4">
              <Ionicons name="receipt-outline" size={56} color="#CF2526" />
            </View>
            <Text className="text-xl font-bold text-gray-800">No orders yet</Text>
            <Text className="text-sm text-gray-500 mt-2 text-center">
              Place your first order from the menu — it will show here with date, items, and
              status.
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/home")}
              className="mt-8 bg-[#CF2526] px-8 py-3 rounded-full"
            >
              <Text className="text-white font-semibold">Order now</Text>
            </TouchableOpacity>
          </View>
        ) : (
          orders.map(renderOrderCard)
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default MyOrders;
