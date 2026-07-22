import React, {
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
} from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  Linking,
  ScrollView,
  ActivityIndicator,
  Animated,
  Dimensions,
  Platform,
  StyleSheet,
  StatusBar,
  Alert,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import * as Location from "expo-location";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "../../config/firebaseConfig";
import { getDrivingRoute, estimateMinutesFromDistanceKm, haversineKm } from "../../utils/routingService";
import { getOrderDeliveryLocation } from "../../utils/orderHelpers";
import ScreenHeader from "../../components/common/ScreenHeader";
import { initNotifications, notifyLocal } from "../../utils/notifications";
import {
  getOrderStatusNotification,
  getRiderNearbyNotification,
} from "../../utils/orderNotifications";

const GOOGLE_MAPS_API_KEY = "AIzaSyDkMhHIeqzP1r6OxHmNsTW8qq8faJJ4fRI";

const HOUSE_OF_CHILLI = {
  latitude: 33.6955375,
  longitude: 73.0136001,
  name: "House of Chilli",
};

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

const C = {
  brand: "#CF2526",
  brandDark: "#A81E1F",
  brandLight: "#FFF0F0",
  brandMid: "#FFD6D6",
  green: "#00A651",
  greenLight: "#E6F7EE",
  bg: "#F7F8FA",
  white: "#FFFFFF",
  text: "#1A1A2E",
  textMid: "#5A5A72",
  textLight: "#9B9BAD",
  border: "#EBEBF0",
  shadow: "#0000001A",
};

const STEPS = [
  {
    key: "pending",
    label: "Order Placed",
    desc: "Waiting for confirmation",
    icon: "silverware-fork-knife",
    lib: "mci",
  },
  {
    key: "confirmed",
    label: "Order Confirmed",
    desc: "Restaurant accepted your order",
    icon: "checkmark-circle",
    lib: "ion",
  },
  {
    key: "preparing",
    label: "Being Prepared",
    desc: "Chef is cooking your food",
    icon: "chef-hat",
    lib: "mci",
  },
  {
    key: "ready",
    label: "Ready for Pickup",
    desc: "Packed and waiting for rider",
    icon: "bag-handle",
    lib: "ion",
  },
  {
    key: "out_for_delivery",
    label: "On the Way",
    desc: "Rider is heading to you",
    icon: "bicycle",
    lib: "ion",
  },
  {
    key: "delivered",
    label: "Delivered!",
    desc: "Enjoy your meal!",
    icon: "home",
    lib: "ion",
  },
];

const STATUS_INDEX_MAP = STEPS.reduce((acc, s, i) => {
  acc[s.key] = i;
  return acc;
}, {});

const normaliseStatus = (raw) => {
  if (!raw) return "pending";
  const s = raw
    .trim()
    .toLowerCase()
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .replace(/[\s-]+/g, "_");
  if (STATUS_INDEX_MAP[s] !== undefined) return s;
  const aliases = {
    order_placed: "pending",
    place: "pending",
    confirm: "confirmed",
    accept: "confirmed",
    accepted: "confirmed",
    prepare: "preparing",
    cooking: "preparing",
    ready_for_pickup: "ready",
    picked_up: "ready",
    on_the_way: "out_for_delivery",
    on_way: "out_for_delivery",
    delivering: "out_for_delivery",
    deliver: "delivered",
    complete: "delivered",
    completed: "delivered",
    done: "delivered",
  };
  return aliases[s] || "pending";
};

// â”€â”€ MAP STYLE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const MAP_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#f8f8f8" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#f8f8f8" }] },
  { featureType: "poi", elementType: "geometry", stylers: [{ color: "#eeeeee" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#e8f5e9" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#f0f0f0" }] },
  { featureType: "transit.line", elementType: "geometry", stylers: [{ color: "#e0e0e0" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#c8dce8" }] },
];

// â”€â”€ HELPERS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const extractOrderId = (o) =>
  o?.id || o?.orderId || o?._id || o?.docId || o?.firestoreId || null;

const parseFirestoreDate = (raw) => {
  if (!raw) return null;
  if (typeof raw.toDate === "function") return raw.toDate();
  if (raw?.seconds) return new Date(raw.seconds * 1000);
  const d = new Date(raw);
  return isNaN(d.getTime()) ? null : d;
};

const decodePolyline = (enc) => {
  const poly = [];
  let i = 0, lat = 0, lng = 0;
  while (i < enc.length) {
    let b, s = 0, r = 0;
    do { b = enc.charCodeAt(i++) - 63; r |= (b & 0x1f) << s; s += 5; } while (b >= 0x20);
    lat += r & 1 ? ~(r >> 1) : r >> 1; s = 0; r = 0;
    do { b = enc.charCodeAt(i++) - 63; r |= (b & 0x1f) << s; s += 5; } while (b >= 0x20);
    lng += r & 1 ? ~(r >> 1) : r >> 1;
    poly.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }
  return poly;
};

const fetchRoute = async (origin, dest) => {
  if (!origin || !dest) return null;
  try {
    const route = await getDrivingRoute(origin, dest);
    if (route?.coords?.length) return route;
  } catch (e) {
    console.warn("[Route]", e.message);
  }
  return null;
};

const reverseGeocode = async ({ latitude, longitude }) => {
  try {
    const r = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&language=en&key=${GOOGLE_MAPS_API_KEY}`
    );
    const d = await r.json();
    if (d.results?.length > 0) return d.results[0].formatted_address;
  } catch (e) {
    console.warn("[Geocode]", e.message);
  }
  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
};

const openGoogleMaps = async ({ origin, destination }) => {
  if (!destination) { Alert.alert("No location", "Delivery address not available yet."); return; }
  const dest = `${destination.latitude},${destination.longitude}`;
  const orig = origin ? `${origin.latitude},${origin.longitude}` : "";
  const web = orig
    ? `https://www.google.com/maps/dir/?api=1&origin=${orig}&destination=${dest}&travelmode=driving`
    : `https://www.google.com/maps/search/?api=1&query=${dest}`;
  if (Platform.OS === "android") { await Linking.openURL(web).catch(() => { }); return; }
  const cg = await Linking.canOpenURL("comgooglemaps://").catch(() => false);
  if (cg) { Linking.openURL(orig ? `comgooglemaps://?saddr=${orig}&daddr=${dest}&directionsmode=driving` : `comgooglemaps://?q=${dest}`); return; }
  const ca = await Linking.canOpenURL("maps://").catch(() => false);
  if (ca) { Linking.openURL(orig ? `maps://?saddr=${orig}&daddr=${dest}&dirflg=d` : `maps://?q=${dest}`); return; }
  Linking.openURL(web);
};

const StepIcon = ({ step, size = 20, color }) => {
  if (step?.lib === "mci") {
    return <MaterialCommunityIcons name={step.icon} size={size} color={color} />;
  }
  return <Ionicons name={step.icon} size={size} color={color} />;
};

const Toast = ({ message, type = "info", visible, onHide }) => {
  const anim = useRef(new Animated.Value(-100)).current;
  useEffect(() => {
    if (visible) {
      Animated.spring(anim, { toValue: 0, tension: 80, friction: 12, useNativeDriver: true }).start();
      const t = setTimeout(() => {
        Animated.timing(anim, { toValue: -120, duration: 280, useNativeDriver: true }).start(onHide);
      }, 3200);
      return () => clearTimeout(t);
    }
  }, [visible]);
  const bg = type === "success" ? C.brand : type === "error" ? C.brand : C.text;
  const icon = type === "success" ? "checkmark-circle" : type === "error" ? "close-circle" : "information-circle";
  if (!visible) return null;
  return (
    <Animated.View style={[st.toast, { backgroundColor: bg, transform: [{ translateY: anim }] }]}>
      <Ionicons name={icon} size={20} color="#fff" style={{ marginRight: 10 }} />
      <Text style={st.toastTxt} numberOfLines={2}>{message}</Text>
    </Animated.View>
  );
};

const DeliveryTracker = () => {
  const router = useRouter();
  const { order: orderParam, orderId: orderIdParam } = useLocalSearchParams();
  const insets = useSafeAreaInsets();

  const initialOrder = useMemo(() => {
    let p = null;
    try { if (orderParam) p = typeof orderParam === "string" ? JSON.parse(orderParam) : orderParam; }
    catch (e) { console.error("[Tracker]", e.message); }
    if (!p && orderIdParam) p = { id: orderIdParam, status: "pending" };
    return p;
  }, []);

  const resolvedOrderId = extractOrderId(initialOrder);

  // State
  const [orderData, setOrderData] = useState(initialOrder);
  const [statusIndex, setStatusIndex] = useState(STATUS_INDEX_MAP[normaliseStatus(initialOrder?.status)] ?? 0);
  const [isCancelled, setIsCancelled] = useState(normaliseStatus(initialOrder?.status) === "cancelled");
  const [loading, setLoading] = useState(!!resolvedOrderId);
  const [error, setError] = useState(null);
  const [isLive, setIsLive] = useState(false);

  const [riderLocation, setRiderLocation] = useState(initialOrder?.riderLocation ?? null);
  const [customerLocation, setCustomerLocation] = useState(initialOrder?.deliveryLocation ?? null);
  const [restaurantLocation, setRestaurantLocation] = useState(initialOrder?.restaurantLocation ?? HOUSE_OF_CHILLI);
  const [routeCoords, setRouteCoords] = useState([]);
  const [liveEtaMinutes, setLiveEtaMinutes] = useState(null);
  const [liveDistanceKm, setLiveDistanceKm] = useState(null);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [riderHeading, setRiderHeading] = useState(initialOrder?.riderLocation?.heading ?? 0);
  const [mapReady, setMapReady] = useState(false);

  const [gpsStatus, setGpsStatus] = useState("idle");
  const [deliveryAddress, setDeliveryAddress] = useState(initialOrder?.deliveryAddress ?? null);

  const [toast, setToast] = useState({ visible: false, message: "", type: "info" });
  const prevStatusRef = useRef(statusIndex);
  const nearNotifiedRef = useRef(false);

  const mapRef = useRef(null);
  const prevRiderRef = useRef(null);
  const riderPulse = useRef(new Animated.Value(1)).current;

  const pulseAnim = useRef(new Animated.Value(0)).current;
  const mapHeightAnim = useRef(new Animated.Value(240)).current;
  const mapFadeAnim = useRef(new Animated.Value(0)).current;
  const card1Anim = useRef(new Animated.Value(0)).current;
  const card2Anim = useRef(new Animated.Value(0)).current;
  const card3Anim = useRef(new Animated.Value(0)).current;
  const card4Anim = useRef(new Animated.Value(0)).current;

  // Entrance animations
  useEffect(() => {
    const anims = [card1Anim, mapFadeAnim, card2Anim, card3Anim, card4Anim];
    Animated.stagger(80, anims.map((a) =>
      Animated.spring(a, { toValue: 1, tension: 60, friction: 10, useNativeDriver: false })
    )).start();
  }, []);

  const cardStyle = (anim) => ({
    opacity: anim,
    transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
  });

  // Notification permission (local alerts while tracking)
  useEffect(() => {
    initNotifications();
  }, []);

  // Pulse
  useEffect(() => {
    if (isCancelled) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: false }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 800, useNativeDriver: false }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [statusIndex, isCancelled]);

  // Map expand
  useEffect(() => {
    Animated.spring(mapHeightAnim, { toValue: mapExpanded ? SCREEN_H * 0.5 : 220, useNativeDriver: false, tension: 80, friction: 12 }).start();
  }, [mapExpanded]);

  const showToast = useCallback((message, type = "info") => {
    setToast({ visible: true, message, type });
  }, []);

  // GPS
  useEffect(() => {
    if (customerLocation) return;
    requestGpsLocation();
  }, []);

  const requestGpsLocation = async () => {
    setGpsStatus("requesting");
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") { setGpsStatus("denied"); return; }
      setGpsStatus("granted");
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      setCustomerLocation(coords);
      const address = await reverseGeocode(coords);
      setDeliveryAddress(address);
      if (resolvedOrderId) {
        await updateDoc(doc(db, "orders", String(resolvedOrderId)), {
          deliveryLocation: coords, deliveryAddress: address,
        }).catch((e) => console.warn("[GPSâ†’Firestore]", e.message));
      }
    } catch (e) {
      console.warn("[GPS]", e.message);
      setGpsStatus("error");
    }
  };

  // Firebase: order
  useEffect(() => {
    if (!resolvedOrderId) { setLoading(false); return; }
    const unsub = onSnapshot(
      doc(db, "orders", String(resolvedOrderId)),
      (snap) => {
        setLoading(false);
        if (!snap.exists()) { setError("Order not found."); setIsLive(false); return; }
        const data = { id: snap.id, ...snap.data() };
        setOrderData(data);
        setIsLive(true);
        setError(null);
        const norm = normaliseStatus(data.status);
        if (norm === "cancelled") { setIsCancelled(true); return; }
        setIsCancelled(false);
        const idx = STATUS_INDEX_MAP[norm] ?? 0;
        if (idx !== prevStatusRef.current) {
          const msg = getOrderStatusNotification(data, norm);
          if (msg) {
            showToast(`${msg.title}. ${msg.body}`, msg.toastType || "info");
            notifyLocal(msg.title, msg.body, {
              orderId: resolvedOrderId,
              status: norm,
              type: "order_status",
            });
          }
        }
        prevStatusRef.current = idx;
        setStatusIndex(idx);
        if (data.restaurantLocation) {
          setRestaurantLocation(data.restaurantLocation);
        } else {
          setRestaurantLocation(HOUSE_OF_CHILLI);
          updateDoc(doc(db, "orders", String(resolvedOrderId)), { restaurantLocation: HOUSE_OF_CHILLI }).catch(() => { });
        }
        if (data.deliveryLocation && gpsStatus !== "granted") setCustomerLocation(data.deliveryLocation);
        const orderDest = getOrderDeliveryLocation(data);
        if (orderDest) setCustomerLocation(orderDest);
        if (data.deliveryAddress && !deliveryAddress) setDeliveryAddress(data.deliveryAddress);
        if (data.riderLocation?.latitude != null) {
          const rl = data.riderLocation;
          setRiderHeading(rl.heading ?? 0);
          setRiderLocation(rl);
          const dest = orderDest || customerLocation;
          const prev = prevRiderRef.current;
          const moved =
            !prev ||
            Math.abs(prev.latitude - rl.latitude) > 0.00005 ||
            Math.abs(prev.longitude - rl.longitude) > 0.00005;
          if (moved && dest) {
            fetchRoute(rl, dest).then((route) => {
              if (route?.coords) {
                setRouteCoords(route.coords);
                setLiveEtaMinutes(route.durationMinutes);
                setLiveDistanceKm(route.distanceKm);
              }
            });
            if (mapRef.current && mapReady) {
              mapRef.current.fitToCoordinates([rl, dest, restaurantLocation].filter(Boolean), {
                edgePadding: { top: 80, right: 80, bottom: 120, left: 80 },
                animated: true,
              });
            }
          }
          prevRiderRef.current = rl;

          if (dest && norm === "out_for_delivery" && !nearNotifiedRef.current) {
            const km = haversineKm(rl, dest);
            if (km != null && km <= 0.5) {
              nearNotifiedRef.current = true;
              const near = getRiderNearbyNotification(data);
              showToast(`${near.title}. ${near.body}`, near.toastType || "success");
              notifyLocal(near.title, near.body, {
                orderId: resolvedOrderId,
                type: "rider_near",
              });
            }
          }
        }
      },
      (err) => {
        console.error("[Tracker]", err.message);
        setLoading(false); setIsLive(false); setError("Live tracking unavailable.");
      }
    );
    return () => unsub();
  }, [resolvedOrderId, mapReady]);

  const fitMapToMarkers = useCallback(() => {
    const coords = [riderLocation, customerLocation, restaurantLocation].filter(Boolean);
    if (coords.length && mapRef.current) {
      mapRef.current.fitToCoordinates(coords, {
        edgePadding: { top: 80, right: 80, bottom: 80, left: 80 },
        animated: true,
      });
    }
  }, [riderLocation, customerLocation, restaurantLocation]);

  useEffect(() => {
    if (mapReady && (riderLocation || customerLocation || restaurantLocation)) {
      const t = setTimeout(fitMapToMarkers, 300);
      return () => clearTimeout(t);
    }
  }, [mapReady, riderLocation, customerLocation, restaurantLocation, fitMapToMarkers]);

  useEffect(() => {
    const dest = customerLocation;
    const origin = riderLocation || restaurantLocation;
    if (!dest || !origin) return;
    fetchRoute(origin, dest).then((route) => {
      if (route?.coords) {
        setRouteCoords(route.coords);
        setLiveEtaMinutes(route.durationMinutes);
        setLiveDistanceKm(route.distanceKm);
      }
    });
  }, [customerLocation?.latitude, customerLocation?.longitude, statusIndex]);

  const getETA = () => {
    if (liveEtaMinutes != null && (statusIndex === 4 || riderLocation)) {
      const arrival = new Date(Date.now() + liveEtaMinutes * 60000);
      return arrival.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    }
    const d = parseFirestoreDate(orderData?.createdAt);
    if (!d) return "--:--";
    const prepMins = statusIndex >= 4 ? 15 : 35;
    return new Date(d.getTime() + prepMins * 60000).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getRemainingMins = () => {
    if (liveEtaMinutes != null && (statusIndex === 4 || riderLocation)) {
      return liveEtaMinutes;
    }
    if (riderLocation && customerLocation) {
      const km = haversineKm(riderLocation, customerLocation);
      const est = estimateMinutesFromDistanceKm(km);
      if (est) return est;
    }
    const d = parseFirestoreDate(orderData?.createdAt);
    if (!d) return null;
    const prepMins = statusIndex >= 4 ? 15 : 35;
    const diff = Math.round((d.getTime() + prepMins * 60000 - Date.now()) / 60000);
    return diff > 0 ? diff : 0;
  };

  const currentStep = STEPS[statusIndex] || STEPS[0];
  const isDelivered = statusIndex === STEPS.length - 1;
  const isOnTheWay = statusIndex === 4;
  const remainingMins = getRemainingMins();

  useEffect(() => {
    if (!isOnTheWay || !riderLocation) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(riderPulse, { toValue: 1.12, duration: 600, useNativeDriver: true }),
        Animated.timing(riderPulse, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isOnTheWay, riderLocation]);
  const hasAnyLocation = !!(riderLocation || customerLocation || restaurantLocation);
  const displayAddress = deliveryAddress || orderData?.deliveryAddress || "Detecting locationâ€¦";

  const initialMapRegion = useMemo(() => {
    const loc = riderLocation || customerLocation || restaurantLocation;
    if (!loc) return null;
    return { latitude: loc.latitude, longitude: loc.longitude, latitudeDelta: 0.025, longitudeDelta: 0.025 };
  }, []);

  if (!initialOrder) {
    return (
      <SafeAreaView style={st.flex1}>
        <View style={st.centered}>
          <Ionicons name="alert-circle-outline" size={64} color={C.brand} />
          <Text style={st.errorTitle}>No order data found</Text>
          <TouchableOpacity onPress={() => router.back()} style={st.primaryBtn}>
            <Text style={st.primaryBtnTxt}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (isCancelled) {
    return (
      <SafeAreaView style={st.flex1}>
        <StatusBar barStyle="dark-content" />
        <View style={st.centered}>
          <View style={[st.guardIcon, { backgroundColor: C.brandLight }]}>
            <Ionicons name="close-circle" size={72} color={C.brand} />
          </View>
          <Text style={[st.guardTitle, { color: C.brand }]}>Order Cancelled</Text>
          <Text style={st.guardSub}>We're sorry about that. Please try placing a new order.</Text>
          <TouchableOpacity onPress={() => router.push("/")} style={[st.primaryBtn, { marginTop: 24 }]}>
            <Text style={st.primaryBtnTxt}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={st.root} edges={["top", "left", "right"]}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />

      <Toast
        message={toast.message}
        type={toast.type}
        visible={toast.visible}
        onHide={() => setToast((t) => ({ ...t, visible: false }))}
      />

      <ScreenHeader
        centerElement={
          <Image
            source={require("../../assets/images/logo.png")}
            style={st.headerLogo}
            resizeMode="contain"
          />
        }
        rightElement={
          <View style={[st.livePill,
          isLive ? { backgroundColor: C.brandLight, borderColor: C.brandMid }
            : loading ? { backgroundColor: "#fffbeb", borderColor: "#fde68a" }
              : { backgroundColor: C.border, borderColor: C.border },
          ]}>
            {loading
              ? <ActivityIndicator size={8} color="#ca8a04" style={{ marginRight: 4 }} />
              : <View style={[st.liveDot, { backgroundColor: isLive ? C.brand : "#9ca3af" }]} />
            }
            <Text style={[st.liveTxt, { color: isLive ? C.brand : loading ? "#a16207" : C.textLight }]}>
              {loading ? "..." : isLive ? "LIVE" : "—"}
            </Text>
          </View>
        }
      />

      {/* SCROLL */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={st.scrollContent} showsVerticalScrollIndicator={false}>
        {(gpsStatus === "denied" || gpsStatus === "error") && (
          <TouchableOpacity style={st.gpsBanner} onPress={requestGpsLocation} activeOpacity={0.85}>
            <Ionicons name="location-outline" size={14} color="#92400e" />
            <Text style={st.gpsBannerTxt}>
              {gpsStatus === "denied" ? "Location access denied. Tap to enable." : "Could not get location. Tap to retry."}
            </Text>
            <Ionicons name="refresh-outline" size={14} color="#92400e" />
          </TouchableOpacity>
        )}
        {gpsStatus === "requesting" && (
          <View style={st.gpsRow}>
            <ActivityIndicator size={12} color={C.brand} style={{ marginRight: 6 }} />
            <Text style={st.gpsRowTxt}>Detecting your delivery locationâ€¦</Text>
          </View>
        )}
        {error && (
          <View style={st.errBanner}>
            <Ionicons name="wifi-outline" size={14} color={C.brand} />
            <Text style={st.errTxt}>{error}</Text>
          </View>
        )}

        {/* HERO STATUS CARD */}
        <Animated.View style={[st.heroCard, cardStyle(card1Anim)]}>
          <View style={[st.heroIconWrap, { backgroundColor: C.brandLight }]}>
            <View style={[st.heroIconInner, { backgroundColor: C.brand }]}>
              <StepIcon step={currentStep} size={26} color={C.white} />
            </View>
            {!isDelivered && <Animated.View style={[st.heroPulse, { opacity: pulseAnim }]} />}
          </View>
          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text style={st.heroLabel}>{currentStep.label}</Text>
            <Text style={st.heroDesc}>{currentStep.desc}</Text>
          </View>
          {!isDelivered && remainingMins !== null && (
            <View style={st.etaBadge}>
              <Ionicons name="time-outline" size={12} color={C.brand} style={{ marginBottom: 1 }} />
              <Text style={st.etaBadgeMin}>{remainingMins}</Text>
              <Text style={st.etaBadgeUnit}>min</Text>
            </View>
          )}
          {isDelivered && (
            <View style={[st.etaBadge, { backgroundColor: C.brandLight, borderColor: C.brandMid }]}>
              <Ionicons name="checkmark-done" size={18} color={C.brand} />
            </View>
          )}
        </Animated.View>

        {/* MAP */}
        <Animated.View style={[st.mapCard, { height: mapHeightAnim, opacity: mapFadeAnim }]}>
          {hasAnyLocation && initialMapRegion ? (
            <MapView
              ref={mapRef}
              style={StyleSheet.absoluteFill}
              provider={PROVIDER_GOOGLE}
              customMapStyle={MAP_STYLE}
              initialRegion={initialMapRegion}
              showsUserLocation={false}
              showsMyLocationButton={false}
              showsCompass={false}
              toolbarEnabled={false}
              moveOnMarkerPress={false}
              onMapReady={() => setMapReady(true)}
            >
              {routeCoords.length > 0 && (
                <Polyline coordinates={routeCoords} strokeColor={C.brand} strokeWidth={3.5} geodesic lineDashPattern={[0]} />
              )}
              {restaurantLocation && (
                <Marker coordinate={restaurantLocation} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} title="House of Chilli">
                  <View style={st.markerRestaurant}><Text style={{ fontSize: 16 }}>ðŸŒ¶ï¸</Text></View>
                </Marker>
              )}
              {customerLocation && (
                <Marker coordinate={customerLocation} anchor={{ x: 0.5, y: 1 }} tracksViewChanges={false} title="Your Location">
                  <View style={st.markerHome}><Ionicons name="home" size={14} color={C.white} /></View>
                </Marker>
              )}
              {riderLocation && (
                <Marker
                  key={`rider-${riderLocation.latitude}-${riderLocation.longitude}`}
                  coordinate={{ latitude: riderLocation.latitude, longitude: riderLocation.longitude }}
                  anchor={{ x: 0.5, y: 0.5 }}
                  flat
                  rotation={riderHeading}
                  tracksViewChanges={false}
                  title={orderData?.riderName || "Your rider"}
                >
                  <Animated.View style={[st.markerRider, { transform: [{ scale: riderPulse }] }]}>
                    <MaterialCommunityIcons name="bike" size={22} color={C.brand} />
                  </Animated.View>
                </Marker>
              )}
            </MapView>
          ) : (
            <View style={st.mapPlaceholder}>
              <Ionicons name="map-outline" size={36} color={C.textLight} />
              <Text style={st.mapPlaceholderTxt}>
                {gpsStatus === "requesting" ? "Getting your locationâ€¦" : "Loading mapâ€¦"}
              </Text>
              <ActivityIndicator color={C.brand} style={{ marginTop: 8 }} />
            </View>
          )}
          <View style={st.mapControls}>
            <TouchableOpacity onPress={() => setMapExpanded((v) => !v)} style={st.mapBtn}>
              <Ionicons name={mapExpanded ? "contract-outline" : "expand-outline"} size={16} color={C.brand} />
            </TouchableOpacity>
            <TouchableOpacity onPress={fitMapToMarkers} style={[st.mapBtn, { marginTop: 6 }]}>
              <Ionicons name="locate-outline" size={16} color={C.brand} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => openGoogleMaps({ origin: riderLocation || restaurantLocation, destination: customerLocation })} style={[st.mapBtn, { marginTop: 6 }]}>
              <Ionicons name="navigate-outline" size={16} color={C.brand} />
            </TouchableOpacity>
          </View>
          <View style={st.mapBottomRow}>
            <View style={st.mapRestaurantChip}>
              <Text style={{ fontSize: 11 }}>ðŸŒ¶ï¸</Text>
              <Text style={st.mapRestaurantChipTxt}>House of Chilli</Text>
            </View>
            {!isDelivered && (
              <View style={st.mapEtaChip}>
                <Ionicons name="time-outline" size={11} color={C.brand} />
                <Text style={st.mapEtaChipTxt}>
                  {remainingMins != null ? `~${remainingMins} min · ` : ""}
                  ETA {getETA()}
                  {liveDistanceKm ? ` · ${liveDistanceKm} km` : ""}
                </Text>
              </View>
            )}
          </View>
          {hasAnyLocation && !riderLocation && isOnTheWay && (
            <View style={st.riderUpdatingChip}>
              <ActivityIndicator size={10} color={C.white} style={{ marginRight: 5 }} />
              <Text style={st.riderUpdatingTxt}>Waiting for rider GPS…</Text>
            </View>
          )}
          {riderLocation && isOnTheWay && (
            <View style={[st.riderUpdatingChip, { backgroundColor: C.green }]}>
              <View style={[st.liveDot, { backgroundColor: C.white, marginRight: 6 }]} />
              <Text style={st.riderUpdatingTxt}>
                {orderData?.riderName || "Rider"} is on the way — live on map
              </Text>
            </View>
          )}
        </Animated.View>

        {/* RIDER CARD */}
        {orderData?.riderName && (
          <Animated.View style={[st.riderCard, cardStyle(card2Anim)]}>
            <View style={st.riderAvatarWrap}>
              <View style={st.riderAvatarRing}>
                {orderData.riderPhoto
                  ? <Image source={{ uri: orderData.riderPhoto }} style={st.riderAvatarImg} />
                  : <View style={st.riderAvatarFallback}>
                    <Ionicons name="person" size={24} color={C.brand} />
                  </View>
                }
              </View>
              <View style={st.riderOnlineDot} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={st.riderName}>{orderData.riderName}</Text>
              <View style={st.riderTagRow}>
                <View style={st.riderTag}>
                  <Ionicons name="bicycle-outline" size={11} color={C.brand} />
                  <Text style={st.riderTagTxt}>{orderData.riderVehicle || "Delivery Rider"}</Text>
                </View>
                <View style={[st.riderTag, { marginLeft: 6 }]}>
                  <Ionicons name="star" size={10} color={C.brand} />
                  <Text style={st.riderTagTxt}>4.9</Text>
                </View>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {orderData.riderPhone && (
                <TouchableOpacity onPress={() => Linking.openURL(`tel:${orderData.riderPhone}`)} style={[st.riderAction, { backgroundColor: C.brandLight }]}>
                  <Ionicons name="call" size={18} color={C.brand} />
                </TouchableOpacity>
              )}
              {isOnTheWay && customerLocation && (
                <TouchableOpacity
                  onPress={() => openGoogleMaps({ origin: riderLocation, destination: customerLocation })}
                  style={[st.riderAction, { backgroundColor: C.brandLight }]}
                >
                  <Ionicons name="navigate" size={18} color={C.brand} />
                </TouchableOpacity>
              )}
            </View>
          </Animated.View>
        )}

        {/* ORDER PROGRESS STEPPER */}
        <Animated.View style={[st.card, cardStyle(card2Anim)]}>
          <View style={st.cardHeader}>
            <Text style={st.cardTitle}>Order Progress</Text>
            <View style={[st.statusPill, { backgroundColor: C.brandLight }]}>
              <View style={[st.statusPillDot, { backgroundColor: C.brand }]} />
              <Text style={[st.statusPillTxt, { color: C.brand }]}>{currentStep.label}</Text>
            </View>
          </View>
          <View style={st.stepper}>
            {STEPS.map((step, i) => {
              const done = i < statusIndex;
              const active = i === statusIndex;
              const future = i > statusIndex;
              const isLast = i === STEPS.length - 1;
              return (
                <View key={step.key} style={st.stepRow}>
                  <View style={st.stepLeft}>
                    {i > 0 && <View style={[st.stepLineTop, done || active ? { backgroundColor: C.brand } : { backgroundColor: C.border }]} />}
                    <View style={[
                      st.stepIconWrap,
                      done && { backgroundColor: C.brand, borderColor: C.brand },
                      active && { backgroundColor: C.brand, borderColor: C.brand },
                      future && { backgroundColor: C.white, borderColor: C.border },
                    ]}>
                      {active && <Animated.View style={[st.stepIconPulse, { opacity: pulseAnim, borderColor: C.brand }]} />}
                      <StepIcon step={step} size={14} color={done || active ? C.white : C.border} />
                    </View>
                    {!isLast && <View style={[st.stepLineBottom, done ? { backgroundColor: C.brand } : { backgroundColor: C.border }]} />}
                  </View>
                  <View style={[st.stepContent, !isLast && { paddingBottom: 20 }]}>
                    <Text style={[
                      st.stepLabel,
                      done && { color: C.textMid, fontWeight: "600" },
                      active && { color: C.brand, fontWeight: "800", fontSize: 14 },
                      future && { color: C.textLight, fontWeight: "400" },
                    ]}>
                      {step.label}
                    </Text>
                    {(done || active) && (
                      <Text style={[st.stepDesc, active && { color: C.brand + "BB" }]}>{step.desc}</Text>
                    )}
                    {done && (
                      <View style={st.stepDoneTag}>
                        <Ionicons name="checkmark" size={10} color={C.brand} />
                        <Text style={st.stepDoneTagTxt}>Completed</Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </Animated.View>

        {/* ORDER DETAILS */}
        {orderData && (
          <Animated.View style={[st.card, cardStyle(card3Anim)]}>
            <Text style={st.cardTitle}>Order Summary</Text>
            <DRow icon="receipt-text-outline" lib="mci" label="Order ID" value={`#${resolvedOrderId?.slice(-8)?.toUpperCase()}`} color={C.brand} />
            <DRow icon="time-outline" lib="ion" label="Ordered at" value={parseFirestoreDate(orderData.createdAt)?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true }) ?? "â€”"} color={C.brand} />
            <DRow icon="alarm-outline" lib="ion" label="Est. arrival" value={getETA()} color={C.brand} />
            <DRow icon="storefront-outline" lib="ion" label="Restaurant" value="House of Chilli" color={C.brand} />
            <DRow icon="location-outline" lib="ion" label="Deliver to" value={displayAddress} color={C.brand} multiline />
            <DRow icon="cash-outline" lib="ion" label="Total paid" value={orderData.totalAmount ? `Rs. ${Number(orderData.totalAmount).toLocaleString()}` : "â€”"} color={C.brand} last />
          </Animated.View>
        )}

        {/* ITEMS */}
        {orderData?.items?.length > 0 && (
          <Animated.View style={[st.card, cardStyle(card4Anim)]}>
            <Text style={st.cardTitle}>Items Ordered</Text>
            {orderData.items.map((item, i) => (
              <View key={i} style={[st.itemRow, i === orderData.items.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={st.itemQtyBadge}>
                  <Text style={st.itemQtyTxt}>{item.quantity || 1}</Text>
                </View>
                <Text style={st.itemName} numberOfLines={2}>{item.name || item.title}</Text>
                {item.price != null && (
                  <Text style={st.itemPrice}>Rs. {(item.price * (item.quantity || 1)).toFixed(0)}</Text>
                )}
              </View>
            ))}
          </Animated.View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FLOATING CTA */}
      <View style={[st.ctaBar, { paddingBottom: Math.max(insets.bottom, Platform.OS === "ios" ? 24 : 16) }]}>
        {isDelivered && (
          <TouchableOpacity
            style={[st.ctaBtn, { backgroundColor: C.brand }]}
            onPress={() =>
              router.push({
                pathname: "/settings/receipt",
                params: { orderId: String(resolvedOrderId) },
              })
            }
          >
            <Ionicons name="star" size={18} color={C.white} />
            <Text style={st.ctaBtnTxt}>Rate Your Order</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={() => openGoogleMaps({ origin: riderLocation || restaurantLocation, destination: customerLocation })}
          style={st.ctaBtnOutline}
        >
          <Ionicons name="map-outline" size={18} color={C.brand} />
          <Text style={[st.ctaBtnTxt, { color: C.text }]}>Open in Maps</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

// â”€â”€ DETAIL ROW â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const DRow = ({ icon, lib = "ion", label, value, color, multiline = false, last = false }) => (
  <View style={[st.dRow, last && { borderBottomWidth: 0 }]}>
    <View style={st.dLabel}>
      {lib === "mci"
        ? <MaterialCommunityIcons name={icon} size={15} color={color} />
        : <Ionicons name={icon} size={15} color={color} />
      }
      <Text style={st.dLabelTxt}>{label}</Text>
    </View>
    <Text style={st.dValue} numberOfLines={multiline ? 3 : 1}>{value}</Text>
  </View>
);

// â”€â”€ MAIN STYLESHEET â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  flex1: { flex: 1, backgroundColor: C.white },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 40 },
  scrollContent: { paddingTop: 12, paddingBottom: 24 },

  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.border },
  headerBack: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  headerCenter: { flex: 1, alignItems: "center" },
  headerLogo: { width: 110, height: 34 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },

  livePill: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20, borderWidth: 1 },
  liveDot: { width: 6, height: 6, borderRadius: 3, marginRight: 4 },
  liveTxt: { fontSize: 10, fontWeight: "800", letterSpacing: 0.5 },

  chatFab: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.brand, alignItems: "center", justifyContent: "center", elevation: 4, shadowColor: C.brand, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 6 },
  badge: { position: "absolute", top: -4, right: -4, backgroundColor: C.brand, borderRadius: 8, minWidth: 16, height: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 3, borderWidth: 1.5, borderColor: C.white },
  badgeTxt: { color: C.white, fontSize: 9, fontWeight: "800" },

  gpsBanner: { flexDirection: "row", alignItems: "center", marginHorizontal: 16, marginBottom: 10, backgroundColor: "#fffbeb", borderWidth: 1, borderColor: "#fde68a", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  gpsBannerTxt: { flex: 1, fontSize: 12, color: "#92400e", fontWeight: "500" },
  gpsRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 6 },
  gpsRowTxt: { fontSize: 12, color: C.textMid },
  errBanner: { flexDirection: "row", alignItems: "center", marginHorizontal: 16, marginBottom: 10, backgroundColor: C.brandLight, borderWidth: 1, borderColor: C.brandMid, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  errTxt: { fontSize: 12, color: C.brand, flex: 1 },

  heroCard: { marginHorizontal: 16, marginBottom: 12, backgroundColor: C.white, borderRadius: 20, padding: 16, flexDirection: "row", alignItems: "center", elevation: 3, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 10 },
  heroIconWrap: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", backgroundColor: C.brandLight },
  heroIconInner: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: C.brand, elevation: 3, shadowColor: C.brand, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 6 },
  heroPulse: { position: "absolute", width: 64, height: 64, borderRadius: 32, backgroundColor: C.brand + "30" },
  heroLabel: { fontSize: 15, fontWeight: "800", color: C.text, letterSpacing: 0.2 },
  heroDesc: { fontSize: 12, color: C.textMid, marginTop: 3, lineHeight: 17 },
  etaBadge: { alignItems: "center", justifyContent: "center", minWidth: 52, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 14, backgroundColor: C.brandLight, borderWidth: 1, borderColor: C.brandMid },
  etaBadgeMin: { fontSize: 18, fontWeight: "900", color: C.brand, lineHeight: 22 },
  etaBadgeUnit: { fontSize: 10, fontWeight: "600", color: C.brand, marginTop: -2 },

  mapCard: { marginHorizontal: 16, borderRadius: 20, overflow: "hidden", backgroundColor: "#e8ecf0", marginBottom: 12, elevation: 3, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 10 },
  mapPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center" },
  mapPlaceholderTxt: { fontSize: 13, color: C.textMid, marginTop: 8 },
  mapControls: { position: "absolute", right: 12, top: 12 },
  mapBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: C.white, alignItems: "center", justifyContent: "center", elevation: 3, shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.12, shadowRadius: 4, marginBottom: 6 },
  mapBottomRow: { position: "absolute", bottom: 10, left: 10, right: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  mapRestaurantChip: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.92)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, gap: 4, elevation: 2 },
  mapRestaurantChipTxt: { fontSize: 11, fontWeight: "700", color: C.text },
  mapEtaChip: { flexDirection: "row", alignItems: "center", backgroundColor: C.white, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, elevation: 2 },
  mapEtaChipTxt: { fontSize: 11, fontWeight: "700", color: C.brand },
  riderUpdatingChip: { position: "absolute", top: 10, left: 10, flexDirection: "row", alignItems: "center", backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  riderUpdatingTxt: { fontSize: 11, color: C.white, fontWeight: "600" },

  markerRestaurant: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.white, alignItems: "center", justifyContent: "center", elevation: 5, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 5, borderWidth: 2, borderColor: C.brand },
  markerHome: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.brand, alignItems: "center", justifyContent: "center", elevation: 5, shadowColor: C.brand, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.4, shadowRadius: 6 },
  markerRider: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.white, alignItems: "center", justifyContent: "center", elevation: 6, shadowColor: "#000", shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.2, shadowRadius: 6, borderWidth: 2.5, borderColor: C.brand },

  riderCard: { marginHorizontal: 16, marginBottom: 12, backgroundColor: C.white, borderRadius: 20, padding: 14, flexDirection: "row", alignItems: "center", elevation: 3, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 10 },
  riderAvatarWrap: { position: "relative" },
  riderAvatarRing: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: C.brand, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  riderAvatarImg: { width: 52, height: 52, borderRadius: 26 },
  riderAvatarFallback: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  riderOnlineDot: { position: "absolute", bottom: 1, right: 1, width: 12, height: 12, borderRadius: 6, backgroundColor: C.green, borderWidth: 2, borderColor: C.white },
  riderName: { fontSize: 14, fontWeight: "800", color: C.text },
  riderTagRow: { flexDirection: "row", marginTop: 5, alignItems: "center" },
  riderTag: { flexDirection: "row", alignItems: "center", backgroundColor: C.brandLight, borderWidth: 1, borderColor: C.brandMid, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3, gap: 4 },
  riderTagTxt: { fontSize: 10, fontWeight: "700", color: C.brand },
  riderAction: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },

  card: { marginHorizontal: 16, marginBottom: 12, backgroundColor: C.white, borderRadius: 20, padding: 16, elevation: 3, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 10 },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  cardTitle: { fontSize: 15, fontWeight: "800", color: C.text, letterSpacing: 0.2 },
  statusPill: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, gap: 5 },
  statusPillDot: { width: 6, height: 6, borderRadius: 3 },
  statusPillTxt: { fontSize: 11, fontWeight: "700" },

  stepper: { paddingLeft: 4 },
  stepRow: { flexDirection: "row" },
  stepLeft: { width: 36, alignItems: "center" },
  stepLineTop: { width: 2, height: 14, borderRadius: 1 },
  stepIconWrap: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, alignItems: "center", justifyContent: "center", zIndex: 1 },
  stepIconPulse: { position: "absolute", width: 32, height: 32, borderRadius: 16, borderWidth: 2, backgroundColor: C.brand + "20" },
  stepLineBottom: { width: 2, flex: 1, borderRadius: 1, minHeight: 16 },
  stepContent: { flex: 1, paddingLeft: 14, paddingTop: 6 },
  stepLabel: { fontSize: 13, color: C.text },
  stepDesc: { fontSize: 11, color: C.textMid, marginTop: 3, lineHeight: 16 },
  stepDoneTag: { flexDirection: "row", alignItems: "center", marginTop: 4, gap: 3 },
  stepDoneTagTxt: { fontSize: 10, fontWeight: "700", color: C.brand },

  dRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.border },
  dLabel: { flexDirection: "row", alignItems: "center", minWidth: 110, gap: 7 },
  dLabelTxt: { fontSize: 13, color: C.textMid, fontWeight: "500" },
  dValue: { fontSize: 13, fontWeight: "700", color: C.text, flex: 1, textAlign: "right", marginLeft: 16 },

  itemRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.border },
  itemQtyBadge: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.brand, alignItems: "center", justifyContent: "center", marginRight: 12 },
  itemQtyTxt: { fontSize: 12, fontWeight: "800", color: C.white },
  itemName: { flex: 1, fontSize: 13, color: C.text, fontWeight: "500", lineHeight: 18 },
  itemPrice: { fontSize: 13, fontWeight: "800", color: C.text, marginLeft: 12 },

  ctaBar: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.border, gap: 8, elevation: 10, shadowColor: "#000", shadowOffset: { width: 0, height: -3 }, shadowOpacity: 0.08, shadowRadius: 10 },
  ctaBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 14, borderRadius: 16, gap: 8, elevation: 2, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 6 },
  ctaBtnOutline: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 13, borderRadius: 16, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.white, gap: 8 },
  ctaBtnTxt: { color: C.white, fontWeight: "700", fontSize: 14, letterSpacing: 0.2 },

  guardIcon: { width: 110, height: 110, borderRadius: 55, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  guardTitle: { fontSize: 22, fontWeight: "900", textAlign: "center" },
  guardSub: { fontSize: 14, color: C.textMid, textAlign: "center", marginTop: 8, lineHeight: 21 },
  primaryBtn: { backgroundColor: C.brand, paddingHorizontal: 32, paddingVertical: 14, borderRadius: 14 },
  primaryBtnTxt: { color: C.white, fontWeight: "700", fontSize: 15 },
  errorTitle: { fontSize: 15, color: C.textMid, marginTop: 14, fontWeight: "600" },

  toast: { position: "absolute", top: 60, left: 20, right: 20, zIndex: 999, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 13, borderRadius: 16, elevation: 20, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 12 },
  toastTxt: { flex: 1, color: C.white, fontSize: 13, fontWeight: "600", lineHeight: 18 },
});
export default DeliveryTracker;
