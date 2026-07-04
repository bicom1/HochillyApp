import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Platform,
  StyleSheet,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../../config/firebaseConfig";
import { markOrderDelivered, updateRiderLocation } from "../../utils/orderAdminService";
import { getOrderDeliveryLocation } from "../../utils/orderHelpers";
import ScreenHeader from "../../components/common/ScreenHeader";

const RESTAURANT = { latitude: 33.6955375, longitude: 73.0136001 };
const BRAND = "#CF2526";

export default function ActiveDelivery() {
  const router = useRouter();
  const { orderId } = useLocalSearchParams();
  const mapRef = useRef(null);
  const watchRef = useRef(null);
  const [order, setOrder] = useState(null);
  const [riderCoords, setRiderCoords] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) return;
    const unsub = onSnapshot(doc(db, "orders", String(orderId)), (snap) => {
      setLoading(false);
      if (snap.exists()) setOrder({ id: snap.id, ...snap.data() });
    });
    return () => unsub();
  }, [orderId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted" || cancelled) return;
      watchRef.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 8, timeInterval: 3000 },
        (pos) => {
          const loc = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            heading: pos.coords.heading ?? 0,
          };
          setRiderCoords(loc);
          if (orderId) updateRiderLocation(orderId, loc).catch(() => {});
          mapRef.current?.animateCamera(
            { center: loc, zoom: 15 },
            { duration: 500 }
          );
        }
      );
    })();
    return () => {
      cancelled = true;
      watchRef.current?.remove();
    };
  }, [orderId]);

  const dest = getOrderDeliveryLocation(order);
  const openNav = () => {
    if (!dest) {
      Alert.alert("No GPS", "Customer location not set on this order.");
      return;
    }
    const q = `${dest.latitude},${dest.longitude}`;
    const url = Platform.select({
      ios: `maps://?daddr=${q}&dirflg=d`,
      android: `google.navigation:q=${q}`,
    });
    Linking.openURL(url).catch(() =>
      Linking.openURL(
        `https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=driving`
      )
    );
  };

  const confirmDelivered = () => {
    Alert.alert("Complete delivery", "Mark this order as delivered?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delivered",
        onPress: async () => {
          await markOrderDelivered(orderId);
          router.back();
        },
      },
    ]);
  };

  const coords = [riderCoords, dest, RESTAURANT].filter(Boolean);

  return (
    <SafeAreaView style={s.root} edges={["top"]}>
      <ScreenHeader
        centerElement={
          <View className="items-center">
            <Text style={s.topKicker}>ACTIVE DELIVERY</Text>
            <Text style={s.topTitle}>On delivery</Text>
            <Text style={s.topSub} numberOfLines={1}>
              #{String(orderId).slice(-6).toUpperCase()} · {order?.address || "Customer"}
            </Text>
          </View>
        }
        rightElement={
          <TouchableOpacity onPress={openNav} style={s.navChip}>
            <Ionicons name="navigate" size={18} color="#fff" />
          </TouchableOpacity>
        }
      />

      {loading ? (
        <ActivityIndicator size="large" color={BRAND} style={{ marginTop: 40 }} />
      ) : (
        <MapView
          ref={mapRef}
          style={s.map}
          provider={PROVIDER_GOOGLE}
          initialRegion={{
            latitude: dest?.latitude || RESTAURANT.latitude,
            longitude: dest?.longitude || RESTAURANT.longitude,
            latitudeDelta: 0.04,
            longitudeDelta: 0.04,
          }}
          showsUserLocation={false}
          onMapReady={() => {
            if (coords.length && mapRef.current) {
              mapRef.current.fitToCoordinates(coords, {
                edgePadding: { top: 80, right: 60, bottom: 200, left: 60 },
                animated: true,
              });
            }
          }}
        >
          <Marker coordinate={RESTAURANT} title="Restaurant">
            <View style={s.pinRest}>
              <Text>🌶️</Text>
            </View>
          </Marker>
          {dest ? (
            <Marker coordinate={dest} title="Customer">
              <View style={s.pinHome}>
                <Ionicons name="home" size={14} color="#fff" />
              </View>
            </Marker>
          ) : null}
          {riderCoords ? (
            <Marker coordinate={riderCoords} anchor={{ x: 0.5, y: 0.5 }}>
              <View style={s.pinRider}>
                <Ionicons name="bicycle" size={22} color={BRAND} />
              </View>
            </Marker>
          ) : null}
          {riderCoords && dest ? (
            <Polyline
              coordinates={[riderCoords, dest]}
              strokeColor={BRAND}
              strokeWidth={4}
            />
          ) : null}
        </MapView>
      )}

      <View style={s.bottomSheet}>
        <Text style={s.sheetLabel}>Customer</Text>
        <Text style={s.sheetAddr} numberOfLines={2}>
          {order?.address || order?.deliveryAddress || "—"}
        </Text>
        {order?.phoneNumber ? (
          <TouchableOpacity
            onPress={() => Linking.openURL(`tel:${order.phoneNumber}`)}
            style={s.callRow}
          >
            <Ionicons name="call" size={18} color={BRAND} />
            <Text style={s.callTxt}>{order.phoneNumber}</Text>
          </TouchableOpacity>
        ) : null}
        <View style={s.btnRow}>
          <TouchableOpacity style={s.btnOutline} onPress={openNav}>
            <Ionicons name="navigate" size={20} color={BRAND} />
            <Text style={s.btnOutlineTxt}>Navigate</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnPrimary} onPress={confirmDelivered}>
            <Ionicons name="checkmark-done" size={20} color="#fff" />
            <Text style={s.btnPrimaryTxt}>Delivered</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#f5f5f5" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  backBtn: { padding: 8 },
  topKicker: {
    fontSize: 11,
    fontWeight: "900",
    color: "#9CA3AF",
    letterSpacing: 0.8,
  },
  topTitle: { fontSize: 16, fontWeight: "800", color: "#111" },
  topSub: { fontSize: 12, color: "#666", marginTop: 2 },
  navChip: {
    backgroundColor: BRAND,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  map: { flex: 1 },
  pinRest: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: BRAND,
  },
  pinHome: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BRAND,
    alignItems: "center",
    justifyContent: "center",
  },
  pinRider: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2.5,
    borderColor: BRAND,
  },
  bottomSheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 28,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 12,
  },
  sheetLabel: { fontSize: 11, fontWeight: "700", color: "#888", letterSpacing: 0.5 },
  sheetAddr: { fontSize: 15, fontWeight: "700", color: "#111", marginTop: 4 },
  callRow: { flexDirection: "row", alignItems: "center", marginTop: 10, gap: 8 },
  callTxt: { color: BRAND, fontWeight: "700" },
  btnRow: { flexDirection: "row", gap: 10, marginTop: 16 },
  btnOutline: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: BRAND,
  },
  btnOutlineTxt: { color: BRAND, fontWeight: "800" },
  btnPrimary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#16a34a",
  },
  btnPrimaryTxt: { color: "#fff", fontWeight: "800" },
});
