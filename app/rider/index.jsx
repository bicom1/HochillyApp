import React, { useMemo, useState, useEffect, useRef } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, Alert, ScrollView, Linking, Platform, StyleSheet } from 'react-native';
import { collection, query, onSnapshot, where } from 'firebase/firestore';
import { db, auth } from '../../config/firebaseConfig';
import { signOut } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useRoleGuard } from '../../hooks/useRoleGuard';
import { acceptOrderAsRider, markOrderDelivered, updateRiderLocation } from '../../utils/orderAdminService';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useToast } from '../../store/toastContext';

const BRAND = "#CF2526";

const RiderDashboard = () => {
  const router = useRouter();
  const { showSuccess, showError, showInfo } = useToast();
  const { ready } = useRoleGuard('driver');
  const locationWatchRef = useRef(null);
  const [orders, setOrders] = useState([]);
  const [myDeliveries, setMyDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('available'); // 'available', 'active', 'completed'
  const [riderId, setRiderId] = useState(null);
  const [riderName, setRiderName] = useState("");

  useEffect(() => {
    if (ready) setupRider();
  }, [ready]);

  useEffect(() => {
    const active = myDeliveries.filter((o) => o.status === 'out_for_delivery');
    if (!active.length || !riderId) {
      if (locationWatchRef.current) {
        locationWatchRef.current.remove();
        locationWatchRef.current = null;
      }
      return;
    }

    let cancelled = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || cancelled) return;

      locationWatchRef.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 15, timeInterval: 8000 },
        (pos) => {
          const loc = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            heading: pos.coords.heading ?? 0,
          };
          active.forEach((order) => {
            updateRiderLocation(order.id, loc).catch(() => {});
          });
        }
      );
    })();

    return () => {
      cancelled = true;
      if (locationWatchRef.current) {
        locationWatchRef.current.remove();
        locationWatchRef.current = null;
      }
    };
  }, [myDeliveries, riderId]);

  const setupRider = async () => {
    const id = await AsyncStorage.getItem('userId');
    const name = await AsyncStorage.getItem('userName');
    setRiderId(id);
    setRiderName(name || "Rider");

    // Listen to ALL orders that are ready for pickup
    const availableQuery = query(collection(db, 'orders'), where('status', '==', 'ready'));
    const unsubAvailable = onSnapshot(availableQuery, (snapshot) => {
      const fetchedOrders = [];
      snapshot.forEach((doc) => fetchedOrders.push({ id: doc.id, ...doc.data() }));
      setOrders(fetchedOrders);
    }, (error) => console.error(error));

    // Listen to MY deliveries
    if (id) {
      const myQuery = query(collection(db, 'orders'), where('riderId', '==', id));
      const unsubMyDeliveries = onSnapshot(myQuery, (snapshot) => {
         const fetchedMyOrders = [];
         snapshot.forEach((doc) => fetchedMyOrders.push({ id: doc.id, ...doc.data() }));
         // sort by newest first
         fetchedMyOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
         setMyDeliveries(fetchedMyOrders);
         setLoading(false);
      }, (error) => {
         console.error(error);
         setLoading(false);
      });

      return () => {
        unsubAvailable();
        unsubMyDeliveries();
      };
    } else {
      setLoading(false);
      return () => unsubAvailable();
    }
  };

  const handleLogout = async () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel', onPress: () => showInfo('Sign out cancelled') },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut(auth);
            await AsyncStorage.clear();
            showSuccess('Signed out successfully');
            router.replace('/signin');
          } catch (error) {
            console.error('Logout error:', error);
            showError('Failed to sign out. Please try again.');
          }
        },
      },
    ]);
  };

  const acceptOrder = async (orderId) => {
    if (!riderId) return;

    try {
      // Get location to append as rider location initially
      const { status } = await Location.requestForegroundPermissionsAsync();
      let currentLocation = null;
      if (status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        currentLocation = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      }

      await acceptOrderAsRider(orderId, riderId, riderName, currentLocation);

      showSuccess("Delivery accepted!");
      setActiveTab('active');
    } catch (error) {
      console.error("Error accepting order:", error);
      showError("Failed to accept order.");
    }
  };

  const markDelivered = async (orderId) => {
    Alert.alert(
      "Confirm Delivery",
      "Are you sure you have successfully delivered this order to the customer?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Yes, Delivered", 
          onPress: async () => {
             try {
               await markOrderDelivered(orderId);
               Alert.alert("Awesome!", "Delivery completed successfully.");
             } catch (error) {
               console.error("Error updating order:", error);
               Alert.alert("Error", "Failed to update order status.");
             }
          }
        }
      ]
    );
  };

  const openNavigation = (address, locationObj) => {
    if (locationObj && locationObj.latitude && locationObj.longitude) {
      const { latitude, longitude } = locationObj;
      const url = Platform.select({
        ios: `maps:${latitude},${longitude}?q=${encodeURIComponent(address)}`,
        android: `geo:${latitude},${longitude}?q=${encodeURIComponent(address)}`
      });
      Linking.openURL(url);
    } else if (address) {
      const url = Platform.select({
        ios: `maps:0,0?q=${encodeURIComponent(address)}`,
        android: `geo:0,0?q=${encodeURIComponent(address)}`
      });
      Linking.openURL(url);
    }
  };

  const getDisplayData = () => {
    if (activeTab === 'available') return orders;
    if (activeTab === 'active') return myDeliveries.filter(o => o.status === 'out_for_delivery');
    if (activeTab === 'completed') return myDeliveries.filter(o => o.status === 'delivered');
    return [];
  };

  const counts = useMemo(() => {
    const available = orders.length;
    const active = myDeliveries.filter((o) => o.status === "out_for_delivery").length;
    const completed = myDeliveries.filter((o) => o.status === "delivered").length;
    return { available, active, completed };
  }, [orders, myDeliveries]);

  const formatMoney = (v) => {
    const n = Number(v || 0);
    return Number.isFinite(n) ? `Rs. ${n.toLocaleString()}` : "Rs. —";
  };

  const formatOrderId = (id) => `#${String(id || "").slice(-6).toUpperCase()}`;

  const renderOrderCard = ({ item }) => {
    const itemsText = item.items ? item.items.map(i => `${i.quantity}x ${i.name}`).join(', ') : 'Unknown items';
    const isAvailable = activeTab === 'available';
    const isActive = activeTab === 'active';
    
    return (
      <View style={st.card}>
        <View style={st.cardTop}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={st.orderId}>{formatOrderId(item.id)}</Text>
            <Text style={st.orderMeta} numberOfLines={1}>
              {item.paymentMethod ? `Payment: ${item.paymentMethod}` : "Payment: —"}
            </Text>
          </View>
          <View style={st.pricePill}>
            <Text style={st.pricePillText}>{formatMoney(item.totalAmount)}</Text>
          </View>
        </View>

        <View style={st.addressBox}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 }}>
            <Ionicons name="location-outline" size={15} color="#6B7280" />
            <Text style={st.addressLabel}>Drop-off</Text>
          </View>
          <Text style={st.addressText} numberOfLines={2}>{item.address || "—"}</Text>
          {item.phoneNumber ? (
            <TouchableOpacity
              onPress={() => Linking.openURL(`tel:${item.phoneNumber}`)}
              style={st.callRow}
              activeOpacity={0.85}
            >
              <Ionicons name="call" size={16} color="#2563EB" />
              <Text style={st.callText}>{item.phoneNumber}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <Text style={st.itemsLine} numberOfLines={2}>
          Items: {itemsText}
        </Text>

        <View style={st.actionsWrap}>
          {isAvailable ? (
            <TouchableOpacity onPress={() => acceptOrder(item.id)} style={st.primaryBtn} activeOpacity={0.88}>
              <Ionicons name="checkmark-circle" size={18} color="#fff" />
              <Text style={st.primaryBtnText}>Accept job</Text>
            </TouchableOpacity>
          ) : null}

          {isActive ? (
            <>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: "/rider/active-delivery",
                    params: { orderId: item.id },
                  })
                }
                style={st.outlineBtn}
                activeOpacity={0.88}
              >
                <Ionicons name="map" size={18} color={BRAND} />
                <Text style={st.outlineBtnText}>Live map</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => openNavigation(item.address, item.deliveryLocation)}
                style={[st.secondaryBtn, { backgroundColor: "#2563EB" }]}
                activeOpacity={0.88}
              >
                <Ionicons name="navigate" size={18} color="#fff" />
                <Text style={st.secondaryBtnText}>Navigate</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => markDelivered(item.id)}
                style={[st.secondaryBtn, { backgroundColor: "#16A34A" }]}
                activeOpacity={0.88}
              >
                <Ionicons name="checkmark-done" size={18} color="#fff" />
                <Text style={st.secondaryBtnText}>Delivered</Text>
              </TouchableOpacity>
            </>
          ) : null}

          {!isAvailable && !isActive ? (
            <View style={st.donePill}>
              <Ionicons name="checkmark-done-outline" size={16} color="#16A34A" />
              <Text style={st.donePillText}>Completed</Text>
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  const tabs = [
    { id: 'available', label: 'Available', icon: 'briefcase-outline', count: counts.available },
    { id: 'active', label: 'Active', icon: 'bicycle-outline', count: counts.active },
    { id: 'completed', label: 'History', icon: 'time-outline', count: counts.completed }
  ];

  const displayData = getDisplayData();

  if (!ready) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#D42129" />
      </View>
    );
  }

  return (
    <SafeAreaView style={st.safe} edges={["top", "left", "right"]}>
      <View style={st.header}>
        <View style={{ flex: 1 }}>
          <Text style={st.headerKicker}>Rider</Text>
          <Text style={st.headerTitle} numberOfLines={1}>
            {riderName || "Rider"}
          </Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={st.iconBtn} activeOpacity={0.85}>
          <Ionicons name="log-out-outline" size={22} color={BRAND} />
        </TouchableOpacity>
      </View>

      <View style={st.tabsBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.tabsRow}>
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={[st.tabChip, active && st.tabChipActive]}
                activeOpacity={0.88}
              >
                <Ionicons name={tab.icon} size={16} color={active ? "#fff" : "#6B7280"} />
                <Text style={[st.tabText, active && st.tabTextActive]}>{tab.label}</Text>
                {tab.count > 0 ? (
                  <View style={[st.tabCount, active && st.tabCountActive]}>
                    <Text style={[st.tabCountText, active && st.tabCountTextActive]}>{tab.count}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={st.body}>
        {loading ? (
          <View style={st.center}>
            <ActivityIndicator size="large" color="#D42129" />
            <Text style={st.centerSub}>Loading…</Text>
          </View>
        ) : displayData.length === 0 ? (
          <View style={st.center}>
            <Ionicons name="bicycle-outline" size={80} color="#E5E7EB" />
            <Text style={st.centerTitle}>No jobs</Text>
            <Text style={st.centerSub}>
              {activeTab === 'available' ? 'There are no orders ready for pickup.' : 'You have no active or past deliveries.'}
            </Text>
          </View>
        ) : (
          <FlatList
            data={displayData}
            renderItem={renderOrderCard}
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

export default RiderDashboard;

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F5F5F5" },
  header: {
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  headerKicker: { fontSize: 11, fontWeight: "800", color: "#9CA3AF", letterSpacing: 0.7, textTransform: "uppercase" },
  headerTitle: { fontSize: 18, fontWeight: "900", color: "#111", marginTop: 2 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFF0F0",
    alignItems: "center",
    justifyContent: "center",
  },
  tabsBar: { backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#EEE" },
  tabsRow: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  tabChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#F3F4F6",
    gap: 8,
    marginRight: 8,
  },
  tabChipActive: { backgroundColor: BRAND },
  tabText: { fontSize: 13, fontWeight: "800", color: "#6B7280" },
  tabTextActive: { color: "#fff" },
  tabCount: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    backgroundColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
  },
  tabCountActive: { backgroundColor: "rgba(255,255,255,0.25)" },
  tabCountText: { fontSize: 11, fontWeight: "900", color: "#374151" },
  tabCountTextActive: { color: "#fff" },
  body: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  centerTitle: { fontSize: 18, fontWeight: "900", color: "#9CA3AF", marginTop: 10 },
  centerSub: { fontSize: 14, color: "#9CA3AF", marginTop: 8, textAlign: "center", lineHeight: 20 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#F0F0F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  orderId: { fontSize: 16, fontWeight: "900", color: "#111" },
  orderMeta: { fontSize: 12, color: "#9CA3AF", marginTop: 3 },
  pricePill: { backgroundColor: "#FFF0F0", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  pricePillText: { color: BRAND, fontWeight: "900", fontSize: 12 },
  addressBox: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#EEF2F7",
    padding: 12,
    borderRadius: 14,
    marginTop: 12,
  },
  addressLabel: { fontSize: 12, fontWeight: "900", color: "#6B7280" },
  addressText: { fontSize: 14, fontWeight: "800", color: "#111" },
  callRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  callText: { color: "#2563EB", fontWeight: "800" },
  itemsLine: { marginTop: 10, fontSize: 12, color: "#6B7280", lineHeight: 18 },
  actionsWrap: { marginTop: 12, gap: 10 },
  primaryBtn: {
    backgroundColor: BRAND,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryBtnText: { color: "#fff", fontWeight: "900", fontSize: 14 },
  outlineBtn: {
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: BRAND,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  outlineBtnText: { color: BRAND, fontWeight: "900", fontSize: 14 },
  secondaryBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  secondaryBtnText: { color: "#fff", fontWeight: "900", fontSize: 14 },
  donePill: {
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  donePillText: { color: "#16A34A", fontWeight: "900" },
});
