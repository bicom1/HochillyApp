import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { fetchAllOrders } from "../../utils/orderService";
import { updateOrderStatus } from "../../utils/orderAdminService";
import { useRoleGuard } from "../../hooks/useRoleGuard";
import { getOrderItemImage } from "../../utils/cartHelpers";

const BRAND = "#CF2526";
const LOGO_SRC = require("../../assets/images/logo.png");

const TABS = [
  { id: "pending", label: "New", icon: "sparkles-outline" },
  { id: "preparing", label: "Cooking", icon: "flame-outline" },
  { id: "ready", label: "Ready", icon: "bag-check-outline" },
  { id: "completed", label: "Done", icon: "checkmark-done-outline" },
];

const statusMeta = (status) => {
  const s = (status || "pending").toLowerCase();
  if (s === "delivered") return { color: "#16A34A", bg: "#DCFCE7", label: "Delivered" };
  if (s === "cancelled") return { color: "#DC2626", bg: "#FEE2E2", label: "Cancelled" };
  if (s === "confirmed") return { color: "#CA8A04", bg: "#FEF9C3", label: "Confirmed" };
  if (s === "preparing") return { color: "#D97706", bg: "#FFEDD5", label: "Preparing" };
  if (s === "ready") return { color: "#2563EB", bg: "#DBEAFE", label: "Ready" };
  if (s === "out_for_delivery") return { color: "#7C3AED", bg: "#EDE9FE", label: "On the way" };
  return { color: BRAND, bg: "#FEE2E2", label: "New order" };
};

const formatWhen = (raw) => {
  if (!raw) return "—";
  const d = raw?.seconds ? new Date(raw.seconds * 1000) : new Date(raw);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function ActionButton({ label, onPress, variant = "primary", icon, disabled, style }) {
  const isPrimary = variant === "primary";
  const isOutline = variant === "outline";
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
      style={[
        styles.actionBtn,
        isPrimary && styles.actionBtnPrimary,
        isOutline && styles.actionBtnOutline,
        variant === "success" && styles.actionBtnSuccess,
        variant === "warning" && styles.actionBtnWarning,
        disabled && styles.actionBtnDisabled,
        style,
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={16}
          color={isOutline ? BRAND : "#fff"}
          style={{ marginRight: 6 }}
        />
      ) : null}
      <Text
        style={[
          styles.actionBtnText,
          isOutline && styles.actionBtnTextOutline,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const ManageOrders = () => {
  const router = useRouter();
  const { ready } = useRoleGuard("admin");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState("pending");

  const load = async () => {
    try {
      const list = await fetchAllOrders();
      setOrders(list);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  useEffect(() => {
    if (ready) load();
  }, [ready]);

  const tabCounts = useMemo(() => {
    const c = { pending: 0, preparing: 0, ready: 0, completed: 0 };
    orders.forEach((o) => {
      const s = (o.status || "pending").toLowerCase();
      if (s === "pending") c.pending++;
      else if (s === "confirmed" || s === "preparing") c.preparing++;
      else if (s === "ready" || s === "out_for_delivery") c.ready++;
      else if (s === "delivered" || s === "cancelled") c.completed++;
    });
    return c;
  }, [orders]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const s = (o.status || "pending").toLowerCase();
      if (activeTab === "pending") return s === "pending";
      if (activeTab === "preparing") return s === "confirmed" || s === "preparing";
      if (activeTab === "ready") return s === "ready" || s === "out_for_delivery";
      return s === "delivered" || s === "cancelled";
    });
  }, [orders, activeTab]);

  const setStatus = async (orderId, status) => {
    try {
      await updateOrderStatus(orderId, status);
      // Reload immediately so the tab + thumbnails update right after action.
      await load();
    } catch {
      Alert.alert("Error", "Could not update order. Check Firestore rules.");
    }
  };

  if (!ready) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={BRAND} />
      </View>
    );
  }

  const renderCard = (order) => {
    const st = statusMeta(order.status);
    const items = order.items || [];
    const menuFirstItems = items
      .filter((i) => (i?.type || "menu") !== "side")
      .concat(items.filter((i) => (i?.type || "menu") === "side"));

    // Prefer a real menu image; don't use the fallback logo when possible.
    const thumbCandidate = menuFirstItems.find((it) => {
      const src = getOrderItemImage(it);
      return src && src !== LOGO_SRC;
    });

    const thumbSource = thumbCandidate
      ? getOrderItemImage(thumbCandidate)
      : menuFirstItems.length > 0
        ? getOrderItemImage(menuFirstItems[0])
        : LOGO_SRC;

    return (
      <View key={order.id} style={styles.card}>
        <View style={styles.cardTop}>
          {thumbSource ? (
            <Image source={thumbSource} style={styles.thumb} />
          ) : (
            <View style={[styles.thumb, styles.thumbPlaceholder]}>
              <Ionicons name="fast-food-outline" size={22} color="#9CA3AF" />
            </View>
          )}
          <View style={styles.cardTopText}>
            <Text style={styles.orderId}>#{order.id?.slice(-8).toUpperCase()}</Text>
            <Text style={styles.orderWhen}>{formatWhen(order.createdAt)}</Text>
            <Text style={styles.orderMeta} numberOfLines={1}>
              {order.phoneNumber || order.email || "No contact"}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: st.bg }]}>
            <Text style={[styles.badgeText, { color: st.color }]}>{st.label}</Text>
          </View>
        </View>

        <Text style={styles.address} numberOfLines={2}>
          {order.address || order.deliveryAddress || "No delivery address"}
        </Text>

        <View style={styles.itemsRow}>
          {items.slice(0, 3).map((item, idx) => (
            <View key={idx} style={styles.itemChip}>
              <Text style={styles.itemChipText} numberOfLines={1}>
                {item.quantity || 1}× {item.name}
              </Text>
            </View>
          ))}
          {items.length > 3 ? (
            <Text style={styles.moreItems}>+{items.length - 3} more</Text>
          ) : null}
        </View>

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Order total</Text>
          <Text style={styles.totalValue}>Rs. {Number(order.totalAmount || 0).toLocaleString()}</Text>
        </View>

        <View style={styles.actionsGrid}>
          {activeTab === "pending" && (
            <ActionButton
              label="Accept order"
              icon="checkmark-circle"
              onPress={() => setStatus(order.id, "confirmed")}
              style={styles.actionFull}
            />
          )}
          {activeTab === "preparing" && (
            <>
              <ActionButton
                label={order.status === "preparing" ? "Cooking…" : "Start cooking"}
                icon="flame"
                variant="warning"
                disabled={order.status === "preparing"}
                onPress={() => setStatus(order.id, "preparing")}
              />
              <ActionButton
                label="Mark ready"
                icon="bag-check"
                variant="success"
                onPress={() => setStatus(order.id, "ready")}
              />
            </>
          )}
          {activeTab === "ready" && order.status === "ready" && (
            <View style={[styles.actionFull, styles.waitingBox]}>
              <Ionicons name="bicycle-outline" size={18} color="#6B7280" />
              <Text style={styles.waitingText}>Waiting for driver to pick up</Text>
            </View>
          )}
          <ActionButton
            label="Live tracking"
            icon="map"
            variant="outline"
            onPress={() =>
              router.push({
                pathname: "/settings/DeliveryTracker",
                params: { orderId: order.id },
              })
            }
            style={activeTab === "pending" ? styles.actionFull : undefined}
          />
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color="#111" />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Manage orders</Text>
          <Text style={styles.headerSub}>{orders.length} orders total</Text>
        </View>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshBtn}>
          <Ionicons name="refresh" size={20} color={BRAND} />
        </TouchableOpacity>
      </View>

      <View style={styles.tabsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsContent}>
          {TABS.map((t) => {
            const active = activeTab === t.id;
            const count = tabCounts[t.id] || 0;
            return (
              <TouchableOpacity
                key={t.id}
                onPress={() => setActiveTab(t.id)}
                style={[styles.tab, active && styles.tabActive]}
                activeOpacity={0.85}
              >
                <Ionicons name={t.icon} size={14} color={active ? "#fff" : "#6B7280"} />
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{t.label}</Text>
                {count > 0 ? (
                  <View style={[styles.tabCount, active && styles.tabCountActive]}>
                    <Text style={[styles.tabCountText, active && styles.tabCountTextActive]}>{count}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={BRAND} />
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {loading && !refreshing ? (
          <View style={styles.emptyWrap}>
            <ActivityIndicator size="large" color={BRAND} />
            <Text style={styles.emptySub}>Loading orders…</Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIcon}>
              <Ionicons name="receipt-outline" size={48} color={BRAND} />
            </View>
            <Text style={styles.emptyTitle}>No orders here</Text>
            <Text style={styles.emptySub}>
              When customers place orders, they appear under the matching tab.
            </Text>
          </View>
        ) : (
          filtered.map(renderCard)
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F5F5F5" },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#F5F5F5" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: { flex: 1, marginLeft: 12 },
  headerTitle: { fontSize: 20, fontWeight: "800", color: "#111" },
  headerSub: { fontSize: 12, color: "#6B7280", marginTop: 2 },
  refreshBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFF0F0",
    alignItems: "center",
    justifyContent: "center",
  },
  tabsWrap: {
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  tabsContent: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    marginRight: 8,
    gap: 6,
  },
  tabActive: { backgroundColor: BRAND },
  tabLabel: { fontSize: 13, fontWeight: "700", color: "#6B7280" },
  tabLabelActive: { color: "#fff" },
  tabCount: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  tabCountActive: { backgroundColor: "rgba(255,255,255,0.3)" },
  tabCountText: { fontSize: 11, fontWeight: "800", color: "#374151" },
  tabCountTextActive: { color: "#fff" },
  listContent: { paddingTop: 12, paddingBottom: 28, paddingHorizontal: 16 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    marginBottom: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#F0F0F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start" },
  thumb: { width: 52, height: 52, borderRadius: 12 },
  thumbPlaceholder: { backgroundColor: "#F3F4F6", alignItems: "center", justifyContent: "center" },
  cardTopText: { flex: 1, marginLeft: 12, marginRight: 8 },
  orderId: { fontSize: 16, fontWeight: "800", color: "#111" },
  orderWhen: { fontSize: 11, color: "#9CA3AF", marginTop: 2 },
  orderMeta: { fontSize: 12, color: "#6B7280", marginTop: 4 },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  badgeText: { fontSize: 11, fontWeight: "800" },
  address: { fontSize: 13, color: "#4B5563", marginTop: 12, lineHeight: 18 },
  itemsRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  itemChip: { backgroundColor: "#F9FAFB", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  itemChipText: { fontSize: 11, color: "#374151", maxWidth: 120 },
  moreItems: { fontSize: 11, color: "#9CA3AF", alignSelf: "center" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  totalLabel: { fontSize: 14, color: "#6B7280", fontWeight: "600" },
  totalValue: { fontSize: 18, fontWeight: "800", color: BRAND },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 14,
  },
  actionBtn: {
    flex: 1,
    minWidth: "47%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  actionBtnPrimary: { backgroundColor: BRAND },
  actionBtnSuccess: { backgroundColor: "#16A34A" },
  actionBtnWarning: { backgroundColor: "#EA580C" },
  actionBtnOutline: {
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: BRAND,
  },
  actionBtnDisabled: { opacity: 0.55 },
  actionBtnText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  actionBtnTextOutline: { color: BRAND },
  actionFull: {
    minWidth: "100%",
    flex: 0,
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "100%",
    width: "100%",
  },
  waitingBox: {
    backgroundColor: "#F3F4F6",
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
  },
  waitingText: { color: "#6B7280", fontWeight: "600", fontSize: 13 },
  emptyWrap: { alignItems: "center", paddingTop: 48, paddingHorizontal: 24 },
  emptyIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#FFF0F0",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: { fontSize: 18, fontWeight: "800", color: "#111" },
  emptySub: { fontSize: 14, color: "#6B7280", textAlign: "center", marginTop: 8, lineHeight: 20 },
});

export default ManageOrders;
