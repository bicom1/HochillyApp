import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { fetchUserOrders } from "../../utils/orderService";
import ScreenHeader from "../../components/common/ScreenHeader";
import OrderLineImage from "../../components/orders/OrderLineImage";
import { useCart } from "../../store/cartContext";
import { useMenu } from "../../store/menuContext";
import { buildMenuCatalogIndex } from "../../utils/menuImageResolver";
import {
  getOrderHistorySummary,
  getFrequentOrderItems,
  isActiveOrder,
  isHistoryOrder,
  orderItemToCartItem,
} from "../../utils/reorderHelpers";
import { Fonts } from "../../constants/Typography";

const TABS = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "history", label: "History" },
];

const formatDateTime = (iso) => {
  if (!iso) return { date: "—", time: "—" };
  const d = iso?.seconds ? new Date(iso.seconds * 1000) : new Date(iso);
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
  if (s === "confirmed") return { color: "#CA8A04", bg: "#FEF9C3", label: "Confirmed" };
  if (s === "preparing" || s === "cooking")
    return { color: "#D97706", bg: "#FEF3C7", label: "Preparing" };
  if (s === "ready") return { color: "#2563EB", bg: "#DBEAFE", label: "Ready" };
  if (s === "on_the_way" || s === "out_for_delivery")
    return { color: "#7C3AED", bg: "#EDE9FE", label: "On the way" };
  return { color: "#CF2526", bg: "#FEE2E2", label: "Pending" };
};

const MyOrders = () => {
  const router = useRouter();
  const { items: menuItems, refreshMenu } = useMenu();
  const { reorderFromOrder, getCartItemCount } = useCart();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState("all");

  const menuCatalog = useMemo(
    () => buildMenuCatalogIndex(menuItems),
    [menuItems]
  );

  useEffect(() => {
    fetchOrders();
    refreshMenu(true);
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
    refreshMenu(true);
    fetchOrders();
  };

  const summary = useMemo(() => getOrderHistorySummary(orders), [orders]);
  const frequentItems = useMemo(() => getFrequentOrderItems(orders, 8), [orders]);

  const filteredOrders = useMemo(() => {
    if (activeTab === "active") return orders.filter(isActiveOrder);
    if (activeTab === "history") return orders.filter(isHistoryOrder);
    return orders;
  }, [orders, activeTab]);

  const handleReorder = useCallback(
    (order) => {
      const run = async (mode) => {
        const ok = await reorderFromOrder(order, { mode });
        if (ok) router.push("/(tabs)/favorites");
      };

      if (getCartItemCount() > 0) {
        Alert.alert(
          "Order again",
          "Your cart already has items. Replace cart or add these items?",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Add to cart", onPress: () => run("merge") },
            { text: "Replace cart", onPress: () => run("replace") },
          ]
        );
      } else {
        run("replace");
      }
    },
    [getCartItemCount, reorderFromOrder, router]
  );

  const handleReorderSingleItem = useCallback(
    (orderItem) => {
      const cartItem = orderItemToCartItem(orderItem);
      if (!cartItem) return;

      const fakeOrder = { items: [orderItem] };
      if (getCartItemCount() > 0) {
        Alert.alert(
          "Add to cart",
          `Add ${orderItem.name} to your cart?`,
          [
            { text: "Cancel", style: "cancel" },
            { text: "Add", onPress: () => reorderFromOrder(fakeOrder, { mode: "merge" }) },
          ]
        );
      } else {
        reorderFromOrder(fakeOrder, { mode: "replace" });
      }
    },
    [getCartItemCount, reorderFromOrder]
  );

  const openOrder = (order) => {
    const status = (order.status || order.deliveryStatus || "").toLowerCase();
    if (status === "delivered") {
      router.push({
        pathname: "/settings/receipt",
        params: { orderId: order.id },
      });
      return;
    }
    router.push({
      pathname: "/settings/DeliveryTracker",
      params: { orderId: order.id },
    });
  };

  const renderOrderItems = (items, max = 3) => {
    if (!items?.length) {
      return (
        <Text className="text-gray-400 text-sm py-2">No item details</Text>
      );
    }

    const visible = items.slice(0, max);
    return (
      <>
        {visible.map((item, idx) => {
          const qty = item.quantity || 1;
          const price = parseFloat(item.price) || 0;
          return (
            <View
              key={`${item.id || idx}_${idx}`}
              className="flex-row items-center py-2 border-t border-gray-50"
            >
              <OrderLineImage
                item={item}
                catalog={menuCatalog}
                className="w-11 h-11 rounded-lg bg-gray-100"
                resizeMode="cover"
              />
              <View className="flex-1 ml-3">
                <Text
                  className="text-gray-900 font-semibold text-sm"
                  numberOfLines={1}
                >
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
        })}
        {items.length > max ? (
          <Text className="text-gray-400 text-xs py-1">
            +{items.length - max} more item{items.length - max > 1 ? "s" : ""}
          </Text>
        ) : null}
      </>
    );
  };

  const renderOrderCard = (order) => {
    const { date, time } = formatDateTime(order.createdAt);
    const st = statusStyle(order.status || order.deliveryStatus);
    const rawStatus = (order.status || order.deliveryStatus || "").toLowerCase();
    const items = order.items || [];
    const itemCount = items.reduce((n, i) => n + (i.quantity || 1), 0);
    const isDelivered = rawStatus === "delivered";

    return (
      <View
        key={order.id}
        className="bg-white mx-4 mb-4 rounded-2xl overflow-hidden border border-gray-100"
        style={{
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
          elevation: 3,
        }}
      >
        <TouchableOpacity onPress={() => openOrder(order)} activeOpacity={0.9}>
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
              <Text
                className="text-xs font-bold uppercase"
                style={{ color: st.color }}
              >
                {st.label}
              </Text>
            </View>
          </View>

          <View className="px-4 pb-1">
            <View className="flex-row items-center flex-wrap gap-2">
              <View className="flex-row items-center bg-gray-50 px-2 py-1 rounded-md">
                <Ionicons
                  name={
                    order.deliveryType === "pickup"
                      ? "storefront-outline"
                      : "bicycle-outline"
                  }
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
                <Text className="text-gray-400 text-xs">
                  · {order.paymentMethod}
                </Text>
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
        </TouchableOpacity>

        <View className="px-4 pb-4 pt-2 flex-row gap-2 border-t border-gray-50">
          <TouchableOpacity
            onPress={() => handleReorder(order)}
            className="flex-1 flex-row items-center justify-center bg-[#CF2526] py-3 rounded-xl"
            activeOpacity={0.88}
          >
            <Ionicons name="refresh" size={18} color="#fff" />
            <Text className="text-white font-bold text-sm ml-2">Order again</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => openOrder(order)}
            className="flex-1 flex-row items-center justify-center bg-gray-100 py-3 rounded-xl"
            activeOpacity={0.88}
          >
            <Ionicons
              name={isDelivered ? "receipt-outline" : "navigate-outline"}
              size={18}
              color="#374151"
            />
            <Text className="text-gray-800 font-bold text-sm ml-2">
              {isDelivered ? "Receipt" : "Track"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F5F5F5]">
      <ScreenHeader
        title="My Orders"
        subtitle={`${orders.length} ${orders.length === 1 ? "order" : "orders"} · Shopping history`}
      />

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
        contentContainerStyle={{ paddingBottom: 32 }}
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
              Place your first order from the menu. Your history, receipts, and
              one-tap reorder will appear here.
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/home")}
              className="mt-8 bg-[#CF2526] px-8 py-3 rounded-full"
            >
              <Text className="text-white font-semibold">Order now</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Summary stats */}
            <View className="mx-4 mt-4 mb-3 flex-row gap-2">
              <View className="flex-1 bg-white rounded-2xl p-4 border border-gray-100">
                <Text
                  className="text-[#CF2526] text-2xl font-bold"
                  style={{ fontFamily: Fonts.Poppins.Bold }}
                >
                  {summary.totalOrders}
                </Text>
                <Text className="text-gray-500 text-xs mt-1">Total orders</Text>
              </View>
              <View className="flex-1 bg-white rounded-2xl p-4 border border-gray-100">
                <Text
                  className="text-[#CF2526] text-2xl font-bold"
                  style={{ fontFamily: Fonts.Poppins.Bold }}
                >
                  {summary.totalSpent >= 1000
                    ? `${(summary.totalSpent / 1000).toFixed(1)}k`
                    : summary.totalSpent.toFixed(0)}
                </Text>
                <Text className="text-gray-500 text-xs mt-1">Rs. spent</Text>
              </View>
              <View className="flex-1 bg-white rounded-2xl p-4 border border-gray-100">
                <Text
                  className="text-gray-900 text-sm font-bold"
                  style={{ fontFamily: Fonts.Poppins.SemiBold }}
                  numberOfLines={2}
                >
                  {summary.lastOrderDate
                    ? summary.lastOrderDate.toLocaleDateString("en-PK", {
                        day: "numeric",
                        month: "short",
                      })
                    : "—"}
                </Text>
                <Text className="text-gray-500 text-xs mt-1">Last order</Text>
              </View>
            </View>

            {/* Frequently ordered */}
            {frequentItems.length > 0 ? (
              <View className="mb-4">
                <View className="px-4 mb-3 flex-row items-center justify-between">
                  <View>
                    <Text
                      className="text-gray-900 text-base font-bold"
                      style={{ fontFamily: Fonts.Poppins.Bold }}
                    >
                      Order again quickly
                    </Text>
                    <Text className="text-gray-500 text-xs mt-0.5">
                      Your most ordered dishes
                    </Text>
                  </View>
                  <Ionicons name="flame" size={20} color="#CF2526" />
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
                >
                  {frequentItems.map((item) => (
                    <TouchableOpacity
                      key={String(item.menuItemId || item.id || item.name)}
                      onPress={() => handleReorderSingleItem(item)}
                      className="bg-white rounded-2xl p-3 border border-gray-100"
                      style={{ width: 130 }}
                      activeOpacity={0.85}
                    >
                      <OrderLineImage
                        item={item}
                        catalog={menuCatalog}
                        className="w-full h-20 rounded-xl bg-gray-100 mb-2"
                        resizeMode="cover"
                      />
                      <Text
                        className="text-gray-900 text-xs font-bold"
                        numberOfLines={2}
                      >
                        {item.name}
                      </Text>
                      <Text className="text-[#CF2526] text-xs font-semibold mt-1">
                        Rs. {Number(item.price || 0).toFixed(0)}
                      </Text>
                      <Text className="text-gray-400 text-[10px] mt-0.5">
                        Ordered {item.orderCount}×
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {/* Tabs */}
            <View className="mx-4 mb-4 flex-row bg-white rounded-2xl p-1 border border-gray-100">
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                const count =
                  tab.id === "active"
                    ? orders.filter(isActiveOrder).length
                    : tab.id === "history"
                      ? orders.filter(isHistoryOrder).length
                      : orders.length;
                return (
                  <TouchableOpacity
                    key={tab.id}
                    onPress={() => setActiveTab(tab.id)}
                    className={`flex-1 py-2.5 rounded-xl items-center ${
                      active ? "bg-[#CF2526]" : ""
                    }`}
                    activeOpacity={0.85}
                  >
                    <Text
                      className={`text-sm font-bold ${
                        active ? "text-white" : "text-gray-600"
                      }`}
                    >
                      {tab.label}
                      {count > 0 ? ` (${count})` : ""}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {filteredOrders.length === 0 ? (
              <View className="items-center py-12 px-8">
                <Ionicons name="folder-open-outline" size={48} color="#D1D5DB" />
                <Text className="text-gray-500 mt-3 text-center">
                  No {activeTab === "active" ? "active" : "past"} orders in this
                  tab.
                </Text>
              </View>
            ) : (
              <View className="pt-1">
                {filteredOrders.map(renderOrderCard)}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default MyOrders;
