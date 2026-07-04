/**
 * RiderApp.jsx
 * Full rider-side delivery app for House of Chilli
 *
 * Features:
 *  - Live order queue with accept/reject
 *  - Real-time GPS location sharing to Firestore
 *  - Order status updates (confirmed → preparing → ready → out_for_delivery → delivered)
 *  - Full chat with customer: text, share live location, send photo
 *  - Rider name shown in customer chat header
 *  - Navigation to customer address via Google Maps
 *
 * Place this file at: app/rider/index.jsx  (or wherever your router expects it)
 */

import React, {
  useEffect, useState, useRef, useCallback,
} from "react";
import {
  View, Text, TouchableOpacity, Image, Linking,
  ScrollView, ActivityIndicator, Animated,
  Dimensions, TextInput, FlatList, Platform,
  StyleSheet, KeyboardAvoidingView, StatusBar,
  Alert, Modal, Switch,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";
import {
  doc, onSnapshot, collection, addDoc, query, orderBy,
  serverTimestamp, writeBatch, updateDoc, where,
} from "firebase/firestore";
import {
  getStorage, ref as storageRef, uploadBytes, getDownloadURL,
} from "firebase/storage";
import { db, auth } from "../../config/firebaseConfig";
import { acceptOrderAsRider, updateRiderLocation } from "../../utils/orderAdminService";
import { getOrderDeliveryLocation } from "../../utils/orderHelpers";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const GOOGLE_MAPS_API_KEY = "AIzaSyDkMhHIeqzP1r6OxHmNsTW8qq8faJJ4fRI";

const RESTAURANT = {
  latitude: 33.7077,
  longitude: 73.0498,
  name: "House of Chilli",
  address: "Main Service Rd E, F-10 Markaz, Islamabad",
};

const { width: SW, height: SH } = Dimensions.get("window");

// ─── COLOUR TOKENS ────────────────────────────────────────────────────────────
const C = {
  brand: "#CF2526",
  brandDark: "#A81E1F",
  brandLight: "#FFF0F0",
  brandMid: "#FFD6D6",
  green: "#16A34A",
  greenLight: "#DCFCE7",
  amber: "#D97706",
  amberLight: "#FEF3C7",
  bg: "#F4F5F7",
  card: "#FFFFFF",
  text: "#111827",
  textMid: "#6B7280",
  textLight: "#9CA3AF",
  border: "#E5E7EB",
  shadow: "#00000014",
};

// Order status flow
const STATUSES = [
  { key: "pending", label: "Pending", next: "confirmed", action: "Confirm Order", icon: "time-outline" },
  { key: "confirmed", label: "Confirmed", next: "preparing", action: "Start Preparing", icon: "checkmark-circle-outline" },
  { key: "preparing", label: "Preparing", next: "ready", action: "Mark Ready", icon: "restaurant-outline" },
  { key: "ready", label: "Ready", next: "out_for_delivery", action: "Picked Up", icon: "bag-handle-outline" },
  { key: "out_for_delivery", label: "Out for Delivery", next: "delivered", action: "Mark Delivered", icon: "bicycle-outline" },
  { key: "delivered", label: "Delivered", next: null, action: null, icon: "home-outline" },
];

const STATUS_MAP = STATUSES.reduce((a, s) => { a[s.key] = s; return a; }, {});

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const decodePolyline = (enc) => {
  const poly = []; let i = 0, lat = 0, lng = 0;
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
    const r = await fetch(`https://maps.googleapis.com/maps/api/directions/json?origin=${origin.latitude},${origin.longitude}&destination=${dest.latitude},${dest.longitude}&mode=driving&key=${GOOGLE_MAPS_API_KEY}`);
    const d = await r.json();
    if (d.routes?.length > 0) return decodePolyline(d.routes[0].overview_polyline.points);
  } catch (e) { console.warn("[Route]", e.message); }
  return null;
};

const formatTime = (ts) => {
  if (!ts) return "—";
  const d = ts?.toDate ? ts.toDate() : new Date(ts.seconds * 1000);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true });
};

const uploadImageToStorage = async (uri, path) => {
  try {
    const storage = getStorage();
    const resp = await fetch(uri);
    const blob = await resp.blob();
    const ref = storageRef(storage, path);
    await uploadBytes(ref, blob);
    return await getDownloadURL(ref);
  } catch (e) {
    console.warn("[Upload]", e.message);
    return null;
  }
};

// ─── MAP STYLE ────────────────────────────────────────────────────────────────
const MAP_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#f8f8f8" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#c8dce8" }] },
];

// ─── TYPING INDICATOR ─────────────────────────────────────────────────────────
const TypingIndicator = () => {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];
  useEffect(() => {
    const anims = dots.map((d, i) => Animated.loop(Animated.sequence([
      Animated.delay(i * 160),
      Animated.timing(d, { toValue: -5, duration: 300, useNativeDriver: true }),
      Animated.timing(d, { toValue: 0, duration: 300, useNativeDriver: true }),
      Animated.delay(600),
    ])));
    anims.forEach(a => a.start());
    return () => anims.forEach(a => a.stop());
  }, []);
  return (
    <View style={{ flexDirection: "row", gap: 4, paddingHorizontal: 2, paddingVertical: 2 }}>
      {dots.map((d, i) => (
        <Animated.View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.textMid, transform: [{ translateY: d }] }} />
      ))}
    </View>
  );
};

// ─── TOAST ────────────────────────────────────────────────────────────────────
const Toast = ({ message, type = "info", visible, onHide }) => {
  const anim = useRef(new Animated.Value(-100)).current;
  useEffect(() => {
    if (visible) {
      Animated.spring(anim, { toValue: 0, tension: 80, friction: 12, useNativeDriver: true }).start();
      const t = setTimeout(() => Animated.timing(anim, { toValue: -120, duration: 280, useNativeDriver: true }).start(onHide), 3200);
      return () => clearTimeout(t);
    }
  }, [visible]);
  const bg = type === "success" ? C.green : type === "error" ? C.brand : C.text;
  const icon = type === "success" ? "checkmark-circle" : type === "error" ? "close-circle" : "information-circle";
  return (
    <Animated.View style={[rst.toast, { backgroundColor: bg, transform: [{ translateY: anim }] }]}>
      <Ionicons name={icon} size={18} color="#fff" style={{ marginRight: 8 }} />
      <Text style={rst.toastTxt} numberOfLines={2}>{message}</Text>
    </Animated.View>
  );
};

// ─── ORDER CARD (in queue) ────────────────────────────────────────────────────
const OrderCard = ({ order, onAccept, onView }) => {
  const status = STATUS_MAP[order.status] || STATUSES[0];
  const statusColor = order.status === "delivered" ? C.green : order.status === "out_for_delivery" ? C.brand : C.amber;
  return (
    <View style={rst.orderCard}>
      <View style={rst.orderCardTop}>
        <View style={{ flex: 1 }}>
          <Text style={rst.orderCardId}>Order #{order.id?.slice(-6)?.toUpperCase()}</Text>
          <Text style={rst.orderCardAddr} numberOfLines={1}>
            📍 {order.deliveryAddress || "Address pending…"}
          </Text>
        </View>
        <View style={[rst.statusBadge, { backgroundColor: statusColor + "18", borderColor: statusColor + "40" }]}>
          <View style={[rst.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[rst.statusBadgeTxt, { color: statusColor }]}>{status.label}</Text>
        </View>
      </View>

      <View style={rst.orderCardMeta}>
        <View style={rst.metaChip}>
          <Ionicons name="time-outline" size={12} color={C.textMid} />
          <Text style={rst.metaChipTxt}>{formatTime(order.createdAt)}</Text>
        </View>
        {order.totalAmount && (
          <View style={rst.metaChip}>
            <Ionicons name="cash-outline" size={12} color={C.textMid} />
            <Text style={rst.metaChipTxt}>Rs. {Number(order.totalAmount).toLocaleString()}</Text>
          </View>
        )}
        {order.items?.length && (
          <View style={rst.metaChip}>
            <Ionicons name="restaurant-outline" size={12} color={C.textMid} />
            <Text style={rst.metaChipTxt}>{order.items.length} item{order.items.length > 1 ? "s" : ""}</Text>
          </View>
        )}
      </View>

      <View style={rst.orderCardActions}>
        <TouchableOpacity style={rst.viewBtn} onPress={() => onView(order)}>
          <Text style={rst.viewBtnTxt}>View Details</Text>
        </TouchableOpacity>
        {["ready", "confirmed", "preparing"].includes(order.status) && (
          <TouchableOpacity style={rst.acceptBtn} onPress={() => onAccept(order)}>
            <Ionicons name="bicycle" size={15} color="#fff" />
            <Text style={rst.acceptBtnTxt}>Accept & Deliver</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

// ─── CHAT PANEL (inside active delivery) ─────────────────────────────────────
const RiderChatPanel = ({ chatId, riderId, riderName, orderId, customerName, onClose }) => {
  const insets = useSafeAreaInsets();
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    if (!chatId) { setLoading(false); return; }
    const q = query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, (snap) => {
      setMsgs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    }, (e) => { console.warn(e); setLoading(false); });
    return () => unsub();
  }, [chatId]);

  // Mark customer messages as read
  useEffect(() => {
    if (!chatId || !msgs.length) return;
    const unread = msgs.filter(m => m.senderType === "customer" && !m.read);
    if (!unread.length) return;
    const batch = writeBatch(db);
    unread.forEach(m => batch.update(doc(db, "chats", chatId, "messages", m.id), { read: true }));
    batch.commit().catch(() => { });
  }, [msgs]);

  const sendText = async () => {
    const text = input.trim();
    if (!text || sending || !chatId) return;
    setSending(true);
    setInput("");
    try {
      await addDoc(collection(db, "chats", chatId, "messages"), {
        text, senderId: riderId, senderType: "rider",
        orderId, createdAt: serverTimestamp(), read: false,
        senderName: riderName,
      });
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    } catch (e) { console.error(e); setInput(text); }
    finally { setSending(false); }
  };

  const sendLocation = async (coords) => {
    if (!chatId || !coords) return;
    try {
      await addDoc(collection(db, "chats", chatId, "messages"), {
        text: "📍 I've shared my live location",
        senderId: riderId, senderType: "rider",
        orderId, createdAt: serverTimestamp(), read: false,
        senderName: riderName,
        type: "location",
        location: { latitude: coords.latitude, longitude: coords.longitude },
      });
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    } catch (e) { console.error(e); }
  };

  const sendPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== "granted") { Alert.alert("Permission needed", "Allow photo access to send photos."); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
    if (result.canceled || !result.assets?.length) return;
    const uri = result.assets[0].uri;
    setSending(true);
    try {
      // Upload to Firebase Storage
      const url = await uploadImageToStorage(uri, `chat_photos/${chatId}/${Date.now()}.jpg`);
      if (!url) { Alert.alert("Upload failed", "Could not upload photo."); return; }
      await addDoc(collection(db, "chats", chatId, "messages"), {
        text: "📷 Sent a photo",
        senderId: riderId, senderType: "rider",
        orderId, createdAt: serverTimestamp(), read: false,
        senderName: riderName,
        type: "image",
        imageUrl: url,
      });
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    } catch (e) { console.error(e); }
    finally { setSending(false); }
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (perm.status !== "granted") { Alert.alert("Permission needed", "Allow camera access."); return; }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (result.canceled || !result.assets?.length) return;
    const uri = result.assets[0].uri;
    setSending(true);
    try {
      const url = await uploadImageToStorage(uri, `chat_photos/${chatId}/${Date.now()}.jpg`);
      if (!url) { Alert.alert("Upload failed", "Could not upload photo."); return; }
      await addDoc(collection(db, "chats", chatId, "messages"), {
        text: "📷 Sent a photo",
        senderId: riderId, senderType: "rider",
        orderId, createdAt: serverTimestamp(), read: false,
        senderName: riderName,
        type: "image",
        imageUrl: url,
      });
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    } catch (e) { console.error(e); }
    finally { setSending(false); }
  };

  const unread = msgs.filter(m => m.senderType === "customer" && !m.read).length;

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[chatSt.root, { paddingTop: insets.top }]}>
        <StatusBar barStyle="light-content" backgroundColor={C.brand} />

        {/* Header */}
        <View style={chatSt.header}>
          <TouchableOpacity onPress={onClose} style={chatSt.backBtn}>
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={chatSt.headerAvatar}>
            <Ionicons name="person" size={18} color="#fff" />
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={chatSt.headerName}>{customerName || "Customer"}</Text>
            <View style={chatSt.onlineRow}>
              <View style={chatSt.onlineDot} />
              <Text style={chatSt.onlineTxt}>Active now</Text>
            </View>
          </View>
          <View style={chatSt.orderTag}>
            <Text style={chatSt.orderTagTxt}>#{orderId?.slice(-6)?.toUpperCase()}</Text>
          </View>
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          {loading ? (
            <View style={chatSt.center}>
              <ActivityIndicator color={C.brand} size="large" />
            </View>
          ) : msgs.length === 0 ? (
            <View style={chatSt.empty}>
              <View style={chatSt.emptyIcon}>
                <Ionicons name="chatbubble-ellipses-outline" size={44} color={C.brand} />
              </View>
              <Text style={chatSt.emptyTitle}>No messages yet</Text>
              <Text style={chatSt.emptySub}>Send a message to the customer</Text>
            </View>
          ) : (
            <FlatList
              ref={listRef}
              data={msgs}
              keyExtractor={i => i.id}
              contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
              showsVerticalScrollIndicator={false}
              onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
              onLayout={() => listRef.current?.scrollToEnd({ animated: false })}
              renderItem={({ item, index }) => {
                const isMe = item.senderType === "rider";
                const prev = msgs[index - 1];
                const showLabel = !isMe && (!prev || prev.senderType !== "rider");
                const ts = item.createdAt?.seconds ? new Date(item.createdAt.seconds * 1000) : null;
                return (
                  <View style={[chatSt.msgRow, { justifyContent: isMe ? "flex-end" : "flex-start" }]}>
                    {!isMe && (
                      <View style={chatSt.custAvatar}>
                        <Ionicons name="person" size={14} color={C.brand} />
                      </View>
                    )}
                    <View style={{ maxWidth: SW * 0.68 }}>
                      {!isMe && showLabel && <Text style={chatSt.senderLabel}>Customer</Text>}
                      <View style={[chatSt.bubble, isMe ? chatSt.bubbleMe : chatSt.bubbleThem]}>
                        {item.type === "image" && item.imageUrl ? (
                          <Image source={{ uri: item.imageUrl }} style={chatSt.bubbleImg} resizeMode="cover" />
                        ) : item.type === "location" && item.location ? (
                          <TouchableOpacity onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${item.location.latitude},${item.location.longitude}`)}>
                            <View style={chatSt.locationChip}>
                              <Ionicons name="location" size={16} color={C.brand} />
                              <Text style={chatSt.locationChipTxt}>View on Map</Text>
                            </View>
                          </TouchableOpacity>
                        ) : null}
                        <Text style={[chatSt.bubbleTxt, { color: isMe ? "#fff" : C.text }]}>{item.text}</Text>
                        {ts && (
                          <View style={chatSt.bubbleFooter}>
                            <Text style={[chatSt.bubbleTime, { color: isMe ? "rgba(255,255,255,0.55)" : C.textLight }]}>
                              {ts.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </Text>
                            {isMe && <Ionicons name={item.read ? "checkmark-done" : "checkmark"} size={12} color={item.read ? "#ffd6d6" : "rgba(255,255,255,0.45)"} style={{ marginLeft: 3 }} />}
                          </View>
                        )}
                      </View>
                    </View>
                  </View>
                );
              }}
            />
          )}

          {/* Input bar */}
          <View style={[chatSt.inputBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            {/* Attachment buttons */}
            <TouchableOpacity onPress={takePhoto} style={chatSt.attachBtn} disabled={sending}>
              <Ionicons name="camera-outline" size={22} color={C.brand} />
            </TouchableOpacity>
            <TouchableOpacity onPress={sendPhoto} style={chatSt.attachBtn} disabled={sending}>
              <Ionicons name="image-outline" size={22} color={C.brand} />
            </TouchableOpacity>

            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Message customer…"
              placeholderTextColor={C.textLight}
              multiline
              style={chatSt.input}
              returnKeyType="send"
              enablesReturnKeyAutomatically
            />
            <TouchableOpacity
              onPress={sendText}
              disabled={!input.trim() || sending}
              style={[chatSt.sendBtn, { opacity: input.trim() && !sending ? 1 : 0.35 }]}
            >
              {sending ? <ActivityIndicator size={16} color="#fff" /> : <Ionicons name="send" size={16} color="#fff" />}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

// ─── ACTIVE DELIVERY VIEW ─────────────────────────────────────────────────────
const ActiveDelivery = ({ order, riderInfo, riderCoords, onStatusUpdate, onOpenChat, chatUnread }) => {
  const [route, setRoute] = useState([]);
  const [mapReady, setMapReady] = useState(false);
  const mapRef = useRef(null);
  const status = STATUS_MAP[order.status] || STATUSES[0];
  const dest = getOrderDeliveryLocation(order);

  useEffect(() => {
    if (riderCoords && dest) {
      fetchRoute(riderCoords, dest).then(r => { if (r) setRoute(r); });
    }
  }, [riderCoords?.latitude, riderCoords?.longitude]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const coords = [riderCoords, dest, RESTAURANT].filter(Boolean);
    if (coords.length) mapRef.current.fitToCoordinates(coords, { edgePadding: { top: 80, right: 60, bottom: 80, left: 60 }, animated: true });
  }, [mapReady, riderCoords]);

  const openNav = () => {
    if (!dest) return;
    const d = `${dest.latitude},${dest.longitude}`;
    const o = riderCoords ? `${riderCoords.latitude},${riderCoords.longitude}` : "";
    const url = `https://www.google.com/maps/dir/?api=1${o ? `&origin=${o}` : ""}&destination=${d}&travelmode=driving`;
    Linking.openURL(url);
  };

  const statusColor = order.status === "delivered" ? C.green : C.brand;

  return (
    <View style={{ flex: 1 }}>
      {/* Map */}
      <View style={rst.activeMap}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          provider={PROVIDER_GOOGLE}
          customMapStyle={MAP_STYLE}
          showsUserLocation={false}
          showsCompass={false}
          showsMyLocationButton={false}
          toolbarEnabled={false}
          onMapReady={() => setMapReady(true)}
          initialRegion={riderCoords ? { ...riderCoords, latitudeDelta: 0.025, longitudeDelta: 0.025 } : { latitude: RESTAURANT.latitude, longitude: RESTAURANT.longitude, latitudeDelta: 0.025, longitudeDelta: 0.025 }}
        >
          {route.length > 0 && <Polyline coordinates={route} strokeColor={C.brand} strokeWidth={3.5} />}
          <Marker coordinate={RESTAURANT} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
            <View style={rst.markerRestaurant}><Text style={{ fontSize: 16 }}>🌶️</Text></View>
          </Marker>
          {dest && (
            <Marker coordinate={dest} anchor={{ x: 0.5, y: 1 }} tracksViewChanges={false}>
              <View style={rst.markerCustomer}><Ionicons name="home" size={14} color="#fff" /></View>
            </Marker>
          )}
          {riderCoords && (
            <Marker coordinate={riderCoords} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
              <View style={rst.markerRider}><Text style={{ fontSize: 18 }}>🛵</Text></View>
            </Marker>
          )}
        </MapView>

        {/* Map controls */}
        <View style={rst.mapBtns}>
          <TouchableOpacity onPress={openNav} style={rst.mapBtn}>
            <Ionicons name="navigate" size={16} color={C.brand} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => mapRef.current?.fitToCoordinates([riderCoords, dest, RESTAURANT].filter(Boolean), { edgePadding: { top: 80, right: 60, bottom: 80, left: 60 }, animated: true })} style={[rst.mapBtn, { marginTop: 6 }]}>
            <Ionicons name="locate-outline" size={16} color={C.brand} />
          </TouchableOpacity>
        </View>

        {/* Restaurant tag */}
        <View style={rst.mapRestTag}>
          <Text style={{ fontSize: 11 }}>🌶️</Text>
          <Text style={rst.mapRestTagTxt}>House of Chilli · F-10 Markaz</Text>
        </View>
      </View>

      {/* Bottom sheet */}
      <ScrollView style={rst.activeSheet} showsVerticalScrollIndicator={false}>
        {/* Status row */}
        <View style={rst.activeStatusRow}>
          <View style={[rst.activeBadge, { backgroundColor: statusColor + "18", borderColor: statusColor + "40" }]}>
            <Ionicons name={status.icon} size={14} color={statusColor} />
            <Text style={[rst.activeBadgeTxt, { color: statusColor }]}>{status.label}</Text>
          </View>
          <Text style={rst.activeOrderId}>#{order.id?.slice(-6)?.toUpperCase()}</Text>
        </View>

        {/* Customer info */}
        <View style={rst.customerRow}>
          <View style={rst.custAvatarLg}>
            <Ionicons name="person" size={22} color={C.brand} />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={rst.custName}>{order.customerName || "Customer"}</Text>
            <Text style={rst.custAddr} numberOfLines={2}>{order.deliveryAddress || "Address not set"}</Text>
          </View>
          <View style={{ gap: 8 }}>
            {order.customerPhone && (
              <TouchableOpacity onPress={() => Linking.openURL(`tel:${order.customerPhone}`)} style={rst.iconAction}>
                <Ionicons name="call" size={18} color={C.brand} />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={onOpenChat} style={[rst.iconAction, { position: "relative" }]}>
              <Ionicons name="chatbubble-ellipses" size={18} color={C.brand} />
              {chatUnread > 0 && (
                <View style={rst.chatBadge}>
                  <Text style={rst.chatBadgeTxt}>{chatUnread > 9 ? "9+" : chatUnread}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Items summary */}
        {order.items?.length > 0 && (
          <View style={rst.itemsWrap}>
            {order.items.map((item, i) => (
              <View key={i} style={rst.itemRow}>
                <View style={rst.itemQty}><Text style={rst.itemQtyTxt}>{item.quantity || 1}x</Text></View>
                <Text style={rst.itemName} numberOfLines={1}>{item.name || item.title}</Text>
                {item.price != null && <Text style={rst.itemPrice}>Rs. {(item.price * (item.quantity || 1)).toFixed(0)}</Text>}
              </View>
            ))}
            <View style={rst.itemTotal}>
              <Text style={rst.itemTotalLabel}>Total</Text>
              <Text style={rst.itemTotalValue}>Rs. {Number(order.totalAmount || 0).toLocaleString()}</Text>
            </View>
          </View>
        )}

        {/* Action button */}
        {status.next && (
          <TouchableOpacity style={rst.statusActionBtn} onPress={() => onStatusUpdate(order.id, status.next)}>
            <Ionicons name="arrow-forward-circle" size={20} color="#fff" style={{ marginRight: 8 }} />
            <Text style={rst.statusActionBtnTxt}>{status.action}</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
};

// ─── MAIN RIDER APP ───────────────────────────────────────────────────────────
const RiderApp = () => {
  const insets = useSafeAreaInsets();

  // Rider profile from Firebase Auth
  const [riderInfo, setRiderInfo] = useState({
    id: "",
    name: "Rider",
    phone: "",
    vehicle: "Motorcycle",
    rating: 4.9,
    photo: null,
  });

  const [tab, setTab] = useState("orders"); // orders | active | profile
  const [orders, setOrders] = useState([]);
  const [activeOrder, setActiveOrder] = useState(null);
  const [riderCoords, setRiderCoords] = useState(null);
  const [gpsActive, setGpsActive] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatUnread, setChatUnread] = useState(0);
  const [toast, setToast] = useState({ visible: false, message: "", type: "info" });
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null); // for detail modal
  const [onlineStatus, setOnlineStatus] = useState(true);

  const gpsWatchRef = useRef(null);
  const prevCoordsRef = useRef(null);
  const activeOrderRef = useRef(null);

  useEffect(() => {
    activeOrderRef.current = activeOrder;
  }, [activeOrder]);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;
    setRiderInfo((prev) => ({
      ...prev,
      id: user.uid,
      name: user.displayName || prev.name || "Rider",
      phone: user.phoneNumber || prev.phone,
    }));
  }, []);

  const showToast = useCallback(
    (message, type = "info") => setToast({ visible: true, message, type }),
    []
  );

  const pushRiderLocation = useCallback(async (orderId, coords) => {
    if (!orderId || !coords) return;
    const prev = prevCoordsRef.current;
    const moved =
      !prev ||
      Math.abs(prev.latitude - coords.latitude) > 0.00008 ||
      Math.abs(prev.longitude - coords.longitude) > 0.00008;
    if (!moved) return;
    prevCoordsRef.current = coords;
    try {
      await updateRiderLocation(orderId, coords);
    } catch (e) {
      console.warn("[Rider GPS]", e.message);
    }
  }, []);

  useEffect(() => {
    if (!riderInfo.id || activeOrder) return;
    const mine = orders.find(
      (o) => o.riderId === riderInfo.id && o.status === "out_for_delivery"
    );
    if (mine) setActiveOrder(mine);
  }, [orders, riderInfo.id, activeOrder]);

  // ── Fetch orders from Firestore ──────────────────────────────────────────
  useEffect(() => {
    // Listen to all non-cancelled orders
    const q = query(collection(db, "orders"), where("status", "!=", "cancelled"));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setOrders(data);
      setLoadingOrders(false);
      // If we have an active order, sync it
      setActiveOrder(prev => {
        if (!prev) return prev;
        const updated = data.find(o => o.id === prev.id);
        return updated || prev;
      });
    }, (e) => { console.error(e); setLoadingOrders(false); });
    return () => unsub();
  }, []);

  // ── Chat unread count for active order ───────────────────────────────────
  useEffect(() => {
    if (!activeOrder?.id) return;
    const chatId = `order_${activeOrder.id}_chat`;
    const q = query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, (snap) => {
      const n = snap.docs.filter(d => d.data().senderType === "customer" && !d.data().read).length;
      setChatUnread(n);
      if (n > 0 && !showChat) showToast("💬 New message from customer", "info");
    }, () => { });
    return () => unsub();
  }, [activeOrder?.id, showChat]);

  // ── GPS tracking ─────────────────────────────────────────────────────────
  const startGPS = useCallback(async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") { showToast("Location permission denied", "error"); return; }
    setGpsActive(true);
    gpsWatchRef.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, timeInterval: 3000, distanceInterval: 8 },
      async (pos) => {
        const coords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          heading: pos.coords.heading || 0,
        };
        setRiderCoords(coords);
        const active = activeOrderRef.current;
        if (active?.id && active.status === "out_for_delivery") {
          await pushRiderLocation(active.id, coords);
        }
      }
    );
  }, [pushRiderLocation]);

  const stopGPS = useCallback(() => {
    gpsWatchRef.current?.remove();
    gpsWatchRef.current = null;
    setGpsActive(false);
  }, []);

  useEffect(() => {
    if (onlineStatus) startGPS();
    else stopGPS();
    return () => stopGPS();
  }, [onlineStatus]);

  // ── Accept order ─────────────────────────────────────────────────────────
  const acceptOrder = async (order) => {
    if (!riderInfo.id) {
      showToast("Sign in as a rider to accept orders", "error");
      return;
    }
    try {
      const loc = riderCoords || (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }).then(
        (p) => ({
          latitude: p.coords.latitude,
          longitude: p.coords.longitude,
          heading: p.coords.heading || 0,
        })
      ).catch(() => null));

      await acceptOrderAsRider(order.id, riderInfo.id, riderInfo.name, loc, {
        riderPhone: riderInfo.phone || null,
        riderVehicle: riderInfo.vehicle || null,
        riderPhoto: riderInfo.photo || null,
      });

      if (loc) await pushRiderLocation(order.id, loc);

      setActiveOrder({
        ...order,
        status: "out_for_delivery",
        deliveryStatus: "out_for_delivery",
        riderId: riderInfo.id,
        riderName: riderInfo.name,
        riderLocation: loc,
      });
      setTab("active");
      showToast("Order accepted — customer can track you live", "success");
    } catch (e) {
      console.error(e);
      showToast("Failed to accept order. Check connection & rider role.", "error");
    }
  };

  // ── Update order status ──────────────────────────────────────────────────
  const updateStatus = async (orderId, newStatus) => {
    try {
      await updateDoc(doc(db, "orders", String(orderId)), { status: newStatus });
      if (newStatus === "delivered") {
        showToast("🎉 Order delivered successfully!", "success");
        setTimeout(() => { setActiveOrder(null); setTab("orders"); }, 1500);
      } else {
        showToast(`Status updated to ${STATUS_MAP[newStatus]?.label}`, "success");
      }
    } catch (e) {
      console.error(e);
      showToast("Failed to update status", "error");
    }
  };

  // ── Share location in chat ───────────────────────────────────────────────
  const shareLocationInChat = async () => {
    if (!activeOrder || !riderCoords) { showToast("Location not available yet", "error"); return; }
    const chatId = `order_${activeOrder.id}_chat`;
    try {
      await addDoc(collection(db, "chats", chatId, "messages"), {
        text: "📍 I've shared my live location",
        senderId: riderInfo.id,
        senderType: "rider",
        orderId: activeOrder.id,
        createdAt: serverTimestamp(),
        read: false,
        senderName: riderInfo.name,
        type: "location",
        location: riderCoords,
      });
      showToast("Location shared with customer", "success");
    } catch (e) { showToast("Failed to share location", "error"); }
  };

  // ── Queue (non-active orders) ────────────────────────────────────────────
  const queue = orders.filter(o => o.status !== "cancelled" && (!activeOrder || o.id !== activeOrder.id));

  // ── RENDER ───────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={rst.root} edges={["top", "left", "right"]}>
      <StatusBar barStyle="dark-content" backgroundColor={C.card} />

      <Toast message={toast.message} type={toast.type} visible={toast.visible} onHide={() => setToast(t => ({ ...t, visible: false }))} />

      {/* ── TOP HEADER ─────────────────────────────────────────────────── */}
      <View style={rst.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={rst.headerAvatar}>
            {riderInfo.photo
              ? <Image source={{ uri: riderInfo.photo }} style={rst.headerAvatarImg} />
              : <Ionicons name="bicycle" size={20} color={C.brand} />
            }
          </View>
          <View>
            <Text style={rst.headerName}>{riderInfo.name}</Text>
            <Text style={rst.headerSub}>House of Chilli · Rider</Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          {/* Online toggle */}
          <View style={rst.onlineToggle}>
            <View style={[rst.onlineDot, { backgroundColor: onlineStatus ? C.green : C.textLight }]} />
            <Text style={[rst.onlineTxt, { color: onlineStatus ? C.green : C.textLight }]}>
              {onlineStatus ? "Online" : "Offline"}
            </Text>
            <Switch
              value={onlineStatus}
              onValueChange={setOnlineStatus}
              trackColor={{ false: C.border, true: C.green + "60" }}
              thumbColor={onlineStatus ? C.green : C.textLight}
              style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
            />
          </View>

          {/* GPS dot */}
          {gpsActive && (
            <View style={rst.gpsPill}>
              <Ionicons name="locate" size={11} color={C.brand} />
              <Text style={rst.gpsPillTxt}>GPS</Text>
            </View>
          )}
        </View>
      </View>

      {/* ── RESTAURANT BANNER ──────────────────────────────────────────── */}
      <View style={rst.restBanner}>
        <Text style={{ fontSize: 13 }}>🌶️</Text>
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={rst.restBannerName}>House of Chilli</Text>
          <Text style={rst.restBannerAddr}>Main Service Rd E, F-10 Markaz, Islamabad</Text>
        </View>
        <TouchableOpacity
          onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${RESTAURANT.latitude},${RESTAURANT.longitude}`)}
          style={rst.restDirBtn}
        >
          <Ionicons name="navigate-outline" size={14} color={C.brand} />
        </TouchableOpacity>
      </View>

      {/* ── TAB BAR ────────────────────────────────────────────────────── */}
      <View style={rst.tabBar}>
        {[
          { key: "orders", label: "Orders", icon: "receipt-outline", badge: queue.length },
          { key: "active", label: "Active", icon: "bicycle-outline", badge: 0 },
          { key: "profile", label: "Profile", icon: "person-outline", badge: 0 },
        ].map(t => (
          <TouchableOpacity key={t.key} style={[rst.tab, tab === t.key && rst.tabActive]} onPress={() => setTab(t.key)}>
            <View style={{ position: "relative" }}>
              <Ionicons name={t.icon} size={20} color={tab === t.key ? C.brand : C.textLight} />
              {t.badge > 0 && (
                <View style={rst.tabBadge}>
                  <Text style={rst.tabBadgeTxt}>{t.badge}</Text>
                </View>
              )}
            </View>
            <Text style={[rst.tabTxt, tab === t.key && { color: C.brand, fontWeight: "700" }]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── CONTENT ────────────────────────────────────────────────────── */}
      <View style={{ flex: 1 }}>

        {/* ORDERS TAB */}
        {tab === "orders" && (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }} showsVerticalScrollIndicator={false}>
            {loadingOrders ? (
              <View style={rst.centered}>
                <ActivityIndicator color={C.brand} size="large" />
                <Text style={rst.centeredTxt}>Loading orders…</Text>
              </View>
            ) : queue.length === 0 ? (
              <View style={rst.centered}>
                <View style={rst.emptyIcon}><Ionicons name="receipt-outline" size={44} color={C.brand} /></View>
                <Text style={rst.emptyTitle}>No orders right now</Text>
                <Text style={rst.emptySub}>New orders will appear here</Text>
              </View>
            ) : (
              queue.map(order => (
                <OrderCard key={order.id} order={order} onAccept={acceptOrder} onView={setSelectedOrder} />
              ))
            )}
            <View style={{ height: 40 }} />
          </ScrollView>
        )}

        {/* ACTIVE TAB */}
        {tab === "active" && (
          activeOrder ? (
            <ActiveDelivery
              order={activeOrder}
              riderInfo={riderInfo}
              riderCoords={riderCoords}
              onStatusUpdate={updateStatus}
              onOpenChat={() => setShowChat(true)}
              chatUnread={chatUnread}
            />
          ) : (
            <View style={[rst.centered, { flex: 1 }]}>
              <View style={rst.emptyIcon}><Ionicons name="bicycle-outline" size={44} color={C.brand} /></View>
              <Text style={rst.emptyTitle}>No active delivery</Text>
              <Text style={rst.emptySub}>Accept an order from the Orders tab</Text>
              <TouchableOpacity style={rst.goToOrdersBtn} onPress={() => setTab("orders")}>
                <Text style={rst.goToOrdersBtnTxt}>View Orders</Text>
              </TouchableOpacity>
            </View>
          )
        )}

        {/* PROFILE TAB */}
        {tab === "profile" && (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
            <View style={rst.profileCard}>
              <View style={rst.profileAvatarWrap}>
                <View style={rst.profileAvatar}>
                  <Ionicons name="person" size={40} color={C.brand} />
                </View>
                <View style={[rst.onlineDot, { position: "absolute", bottom: 4, right: 4, width: 14, height: 14, borderWidth: 2, borderColor: C.card }]} />
              </View>
              <Text style={rst.profileName}>{riderInfo.name}</Text>
              <Text style={rst.profileSub}>{riderInfo.vehicle}</Text>
              <View style={rst.profileStats}>
                <View style={rst.profileStat}>
                  <Text style={rst.profileStatVal}>4.9 ⭐</Text>
                  <Text style={rst.profileStatLabel}>Rating</Text>
                </View>
                <View style={rst.profileStatDiv} />
                <View style={rst.profileStat}>
                  <Text style={rst.profileStatVal}>{orders.filter(o => o.riderName === riderInfo.name && o.status === "delivered").length}</Text>
                  <Text style={rst.profileStatLabel}>Deliveries</Text>
                </View>
                <View style={rst.profileStatDiv} />
                <View style={rst.profileStat}>
                  <Text style={rst.profileStatVal}>{onlineStatus ? "Online" : "Away"}</Text>
                  <Text style={rst.profileStatLabel}>Status</Text>
                </View>
              </View>
            </View>

            <View style={rst.card}>
              <Text style={rst.cardTitle}>Rider Details</Text>
              <View style={rst.profileRow}>
                <Ionicons name="person-outline" size={16} color={C.brand} />
                <Text style={rst.profileRowLabel}>Name</Text>
                <Text style={rst.profileRowVal}>{riderInfo.name}</Text>
              </View>
              <View style={rst.profileRow}>
                <Ionicons name="call-outline" size={16} color={C.brand} />
                <Text style={rst.profileRowLabel}>Phone</Text>
                <Text style={rst.profileRowVal}>{riderInfo.phone}</Text>
              </View>
              <View style={rst.profileRow}>
                <MaterialCommunityIcons name="motorbike" size={16} color={C.brand} />
                <Text style={rst.profileRowLabel}>Vehicle</Text>
                <Text style={rst.profileRowVal}>{riderInfo.vehicle}</Text>
              </View>
              <View style={[rst.profileRow, { borderBottomWidth: 0 }]}>
                <Ionicons name="locate-outline" size={16} color={C.brand} />
                <Text style={rst.profileRowLabel}>GPS</Text>
                <Text style={rst.profileRowVal}>{gpsActive ? `Active · ${riderCoords ? `${riderCoords.latitude.toFixed(4)}, ${riderCoords.longitude.toFixed(4)}` : "acquiring…"}` : "Off"}</Text>
              </View>
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>
        )}
      </View>

      {/* ── ORDER DETAIL MODAL ──────────────────────────────────────────── */}
      {selectedOrder && (
        <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSelectedOrder(null)}>
          <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
            <View style={rst.modalHeader}>
              <TouchableOpacity onPress={() => setSelectedOrder(null)} style={rst.modalBack}>
                <Ionicons name="close" size={22} color={C.text} />
              </TouchableOpacity>
              <Text style={rst.modalTitle}>Order #{selectedOrder.id?.slice(-6)?.toUpperCase()}</Text>
              <View style={{ width: 36 }} />
            </View>
            <ScrollView contentContainerStyle={{ padding: 16 }}>
              <View style={rst.card}>
                <Text style={rst.cardTitle}>Delivery Info</Text>
                <View style={rst.profileRow}>
                  <Ionicons name="person-outline" size={15} color={C.brand} />
                  <Text style={rst.profileRowLabel}>Customer</Text>
                  <Text style={rst.profileRowVal}>{selectedOrder.customerName || "—"}</Text>
                </View>
                <View style={rst.profileRow}>
                  <Ionicons name="location-outline" size={15} color={C.brand} />
                  <Text style={rst.profileRowLabel}>Address</Text>
                  <Text style={[rst.profileRowVal, { flex: 1 }]} numberOfLines={3}>{selectedOrder.deliveryAddress || "—"}</Text>
                </View>
                <View style={[rst.profileRow, { borderBottomWidth: 0 }]}>
                  <Ionicons name="cash-outline" size={15} color={C.brand} />
                  <Text style={rst.profileRowLabel}>Total</Text>
                  <Text style={rst.profileRowVal}>Rs. {Number(selectedOrder.totalAmount || 0).toLocaleString()}</Text>
                </View>
              </View>

              {selectedOrder.items?.length > 0 && (
                <View style={rst.card}>
                  <Text style={rst.cardTitle}>Items</Text>
                  {selectedOrder.items.map((item, i) => (
                    <View key={i} style={[rst.itemRow, i === selectedOrder.items.length - 1 && { borderBottomWidth: 0 }]}>
                      <View style={rst.itemQty}><Text style={rst.itemQtyTxt}>{item.quantity || 1}x</Text></View>
                      <Text style={rst.itemName} numberOfLines={1}>{item.name || item.title}</Text>
                      {item.price != null && <Text style={rst.itemPrice}>Rs. {(item.price * (item.quantity || 1)).toFixed(0)}</Text>}
                    </View>
                  ))}
                </View>
              )}

              {selectedOrder.status === "ready" && (
                <TouchableOpacity style={rst.statusActionBtn} onPress={() => { setSelectedOrder(null); acceptOrder(selectedOrder); }}>
                  <Ionicons name="bicycle" size={18} color="#fff" style={{ marginRight: 8 }} />
                  <Text style={rst.statusActionBtnTxt}>Accept & Start Delivery</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}

      {/* ── CHAT MODAL ─────────────────────────────────────────────────── */}
      {showChat && activeOrder && (
        <RiderChatPanel
          chatId={`order_${activeOrder.id}_chat`}
          riderId={riderInfo.id}
          riderName={riderInfo.name}
          orderId={activeOrder.id}
          customerName={activeOrder.customerName}
          onClose={() => setShowChat(false)}
        />
      )}
    </SafeAreaView>
  );
};

// ─── DETAIL ROW ───────────────────────────────────────────────────────────────
const DRow = ({ icon, label, value }) => (
  <View style={rst.profileRow}>
    <Ionicons name={icon} size={15} color={C.brand} />
    <Text style={rst.profileRowLabel}>{label}</Text>
    <Text style={rst.profileRowVal}>{value}</Text>
  </View>
);

// ─── MAIN STYLESHEET ──────────────────────────────────────────────────────────
const rst = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  centered: { alignItems: "center", justifyContent: "center", paddingTop: 60, paddingHorizontal: 32 },
  centeredTxt: { fontSize: 13, color: C.textMid, marginTop: 12 },

  // Header
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.border },
  headerAvatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.brandLight, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: C.brandMid },
  headerAvatarImg: { width: 42, height: 42, borderRadius: 21 },
  headerName: { fontSize: 15, fontWeight: "800", color: C.text },
  headerSub: { fontSize: 11, color: C.textMid, marginTop: 1 },

  onlineToggle: { flexDirection: "row", alignItems: "center", gap: 5 },
  onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.green },
  onlineTxt: { fontSize: 12, fontWeight: "700", color: C.green },

  gpsPill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, backgroundColor: C.brandLight, borderWidth: 1, borderColor: C.brandMid },
  gpsPillTxt: { fontSize: 10, fontWeight: "800", color: C.brand },

  // Restaurant banner
  restBanner: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10, backgroundColor: C.brandLight, borderBottomWidth: 1, borderBottomColor: C.brandMid },
  restBannerName: { fontSize: 12, fontWeight: "800", color: C.brand },
  restBannerAddr: { fontSize: 11, color: C.brandDark, marginTop: 1 },
  restDirBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.card, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.brandMid },

  // Tab bar
  tabBar: { flexDirection: "row", backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.border },
  tab: { flex: 1, alignItems: "center", paddingVertical: 10, gap: 3 },
  tabActive: { borderBottomWidth: 2, borderBottomColor: C.brand },
  tabTxt: { fontSize: 11, color: C.textLight, fontWeight: "500" },
  tabBadge: { position: "absolute", top: -5, right: -8, backgroundColor: C.brand, borderRadius: 8, minWidth: 16, height: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  tabBadgeTxt: { fontSize: 9, color: "#fff", fontWeight: "800" },

  // Order card
  orderCard: { backgroundColor: C.card, borderRadius: 18, padding: 14, marginBottom: 12, elevation: 2, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
  orderCardTop: { flexDirection: "row", alignItems: "flex-start", marginBottom: 10 },
  orderCardId: { fontSize: 14, fontWeight: "800", color: C.text, marginBottom: 3 },
  orderCardAddr: { fontSize: 12, color: C.textMid },
  statusBadge: { flexDirection: "row", alignItems: "center", paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20, borderWidth: 1, gap: 5 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusBadgeTxt: { fontSize: 10, fontWeight: "700" },
  orderCardMeta: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 },
  metaChip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border },
  metaChipTxt: { fontSize: 11, color: C.textMid, fontWeight: "500" },
  orderCardActions: { flexDirection: "row", gap: 8 },
  viewBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5, borderColor: C.border, alignItems: "center" },
  viewBtnTxt: { fontSize: 13, fontWeight: "600", color: C.text },
  acceptBtn: { flex: 1.5, flexDirection: "row", paddingVertical: 10, borderRadius: 12, backgroundColor: C.brand, alignItems: "center", justifyContent: "center", gap: 6, elevation: 2 },
  acceptBtnTxt: { fontSize: 13, fontWeight: "700", color: "#fff" },

  // Active delivery
  activeMap: { height: SH * 0.38, backgroundColor: "#e8ecf0", position: "relative" },
  activeSheet: { flex: 1, backgroundColor: C.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, marginTop: -20, paddingHorizontal: 16, paddingTop: 16 },
  activeStatusRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  activeBadge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  activeBadgeTxt: { fontSize: 12, fontWeight: "700" },
  activeOrderId: { fontSize: 13, fontWeight: "700", color: C.textMid },

  customerRow: { flexDirection: "row", alignItems: "center", marginBottom: 14, padding: 12, backgroundColor: C.bg, borderRadius: 14 },
  custAvatarLg: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.brandLight, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: C.brandMid },
  custName: { fontSize: 14, fontWeight: "800", color: C.text },
  custAddr: { fontSize: 12, color: C.textMid, marginTop: 3, lineHeight: 16 },
  iconAction: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.brandLight, alignItems: "center", justifyContent: "center" },
  chatBadge: { position: "absolute", top: -3, right: -3, backgroundColor: C.brand, borderRadius: 7, minWidth: 14, height: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 2, borderWidth: 1.5, borderColor: C.card },
  chatBadgeTxt: { fontSize: 8, color: "#fff", fontWeight: "800" },

  itemsWrap: { backgroundColor: C.bg, borderRadius: 14, padding: 12, marginBottom: 14 },
  itemRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border },
  itemQty: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.brand, alignItems: "center", justifyContent: "center", marginRight: 10 },
  itemQtyTxt: { fontSize: 11, fontWeight: "800", color: "#fff" },
  itemName: { flex: 1, fontSize: 13, color: C.text, fontWeight: "500" },
  itemPrice: { fontSize: 13, fontWeight: "700", color: C.text },
  itemTotal: { flexDirection: "row", justifyContent: "space-between", paddingTop: 10, marginTop: 4 },
  itemTotalLabel: { fontSize: 13, fontWeight: "700", color: C.textMid },
  itemTotalValue: { fontSize: 14, fontWeight: "900", color: C.brand },

  statusActionBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 15, borderRadius: 16, backgroundColor: C.brand, marginBottom: 8, elevation: 3, shadowColor: C.brand, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 8 },
  statusActionBtnTxt: { fontSize: 15, fontWeight: "800", color: "#fff" },

  // Map overlays
  mapBtns: { position: "absolute", right: 12, top: 12 },
  mapBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.card, alignItems: "center", justifyContent: "center", elevation: 3, shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.12, shadowRadius: 4, marginBottom: 6 },
  mapRestTag: { position: "absolute", bottom: 28, left: 12, flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.92)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, gap: 5, elevation: 2 },
  mapRestTagTxt: { fontSize: 11, fontWeight: "700", color: C.text },

  // Markers
  markerRestaurant: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: C.brand, elevation: 4 },
  markerCustomer: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.brand, alignItems: "center", justifyContent: "center", elevation: 4 },
  markerRider: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.card, alignItems: "center", justifyContent: "center", borderWidth: 2.5, borderColor: C.brand, elevation: 5 },

  // Empty states
  emptyIcon: { width: 88, height: 88, borderRadius: 44, backgroundColor: C.brandLight, alignItems: "center", justifyContent: "center", marginBottom: 16, borderWidth: 2, borderColor: C.brandMid },
  emptyTitle: { fontSize: 17, fontWeight: "800", color: C.text, marginBottom: 6 },
  emptySub: { fontSize: 13, color: C.textMid, textAlign: "center", lineHeight: 19 },
  goToOrdersBtn: { marginTop: 20, paddingHorizontal: 28, paddingVertical: 12, borderRadius: 14, backgroundColor: C.brand },
  goToOrdersBtnTxt: { fontSize: 14, fontWeight: "700", color: "#fff" },

  // Profile
  profileCard: { backgroundColor: C.card, borderRadius: 20, padding: 20, alignItems: "center", marginBottom: 12, elevation: 2, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
  profileAvatarWrap: { position: "relative", marginBottom: 12 },
  profileAvatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: C.brandLight, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: C.brandMid },
  profileName: { fontSize: 20, fontWeight: "900", color: C.text },
  profileSub: { fontSize: 13, color: C.textMid, marginTop: 4, marginBottom: 16 },
  profileStats: { flexDirection: "row", alignItems: "center", width: "100%" },
  profileStat: { flex: 1, alignItems: "center" },
  profileStatVal: { fontSize: 16, fontWeight: "800", color: C.text },
  profileStatLabel: { fontSize: 11, color: C.textMid, marginTop: 2 },
  profileStatDiv: { width: 1, height: 32, backgroundColor: C.border },
  card: { backgroundColor: C.card, borderRadius: 18, padding: 14, marginBottom: 12, elevation: 2, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
  cardTitle: { fontSize: 14, fontWeight: "800", color: C.text, marginBottom: 12 },
  profileRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.border, gap: 10 },
  profileRowLabel: { fontSize: 12, color: C.textMid, width: 70 },
  profileRowVal: { fontSize: 13, fontWeight: "600", color: C.text, flex: 1 },

  // Modal
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 14, backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.border },
  modalBack: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  modalTitle: { fontSize: 15, fontWeight: "800", color: C.text },

  // Toast
  toast: { position: "absolute", top: 60, left: 20, right: 20, zIndex: 999, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 13, borderRadius: 16, elevation: 20, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 12 },
  toastTxt: { flex: 1, color: "#fff", fontSize: 13, fontWeight: "600", lineHeight: 18 },
});

// ─── CHAT MODAL STYLESHEET ────────────────────────────────────────────────────
const chatSt = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F4F5F7" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, backgroundColor: C.brand, elevation: 6, shadowColor: C.brand, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center", marginRight: 4 },
  headerAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "rgba(255,255,255,0.4)" },
  headerName: { fontSize: 15, fontWeight: "800", color: "#fff" },
  onlineRow: { flexDirection: "row", alignItems: "center", marginTop: 2, gap: 5 },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#4ade80" },
  onlineTxt: { fontSize: 11, color: "rgba(255,255,255,0.8)", fontWeight: "600" },
  orderTag: { backgroundColor: "rgba(255,255,255,0.18)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  orderTagTxt: { fontSize: 11, fontWeight: "800", color: "#fff", letterSpacing: 0.5 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  emptyIcon: { width: 88, height: 88, borderRadius: 44, backgroundColor: C.brandLight, alignItems: "center", justifyContent: "center", marginBottom: 16, borderWidth: 2, borderColor: C.brandMid },
  emptyTitle: { fontSize: 17, fontWeight: "800", color: C.text, marginBottom: 6 },
  emptySub: { fontSize: 13, color: C.textMid, textAlign: "center" },
  msgRow: { flexDirection: "row", alignItems: "flex-end", marginVertical: 3 },
  custAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.brandLight, alignItems: "center", justifyContent: "center", marginRight: 6, borderWidth: 1, borderColor: C.brandMid },
  senderLabel: { fontSize: 11, fontWeight: "600", color: C.textMid, marginBottom: 3, marginLeft: 4 },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  bubbleMe: { backgroundColor: C.brand, borderBottomRightRadius: 4, elevation: 2, shadowColor: C.brand, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4 },
  bubbleThem: { backgroundColor: "#fff", borderBottomLeftRadius: 4, borderWidth: 1, borderColor: C.border },
  bubbleImg: { width: 200, height: 150, borderRadius: 12, marginBottom: 4 },
  locationChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 4, paddingHorizontal: 4, marginBottom: 4 },
  locationChipTxt: { fontSize: 13, fontWeight: "700", color: C.brand, textDecorationLine: "underline" },
  bubbleTxt: { fontSize: 14, lineHeight: 20 },
  bubbleFooter: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", marginTop: 4 },
  bubbleTime: { fontSize: 10 },
  inputBar: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 12, paddingTop: 10, backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: C.border, gap: 6 },
  attachBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.brandLight, alignItems: "center", justifyContent: "center" },
  input: { flex: 1, backgroundColor: C.bg, borderRadius: 24, paddingHorizontal: 16, paddingVertical: Platform.OS === "ios" ? 10 : 8, fontSize: 14, maxHeight: 100, borderWidth: 1.5, borderColor: C.border, color: C.text },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.brand, alignItems: "center", justifyContent: "center", elevation: 3, shadowColor: C.brand, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 5 },
});

export default RiderApp;