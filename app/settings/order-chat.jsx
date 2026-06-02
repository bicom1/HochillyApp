/**
 * OrderChatScreen.jsx  ✅ FIXED VERSION
 * ─────────────────────────────────────────────────────────────────────────────
 * Standalone chat screen — works as a dedicated route.
 * The same chat logic is also embedded in DeliveryTracker's slide-out panel.
 *
 * FIXES:
 *   1. FlatList NOT inverted — uses scrollToEnd() instead, which is more
 *      reliable for chat that grows from the top.
 *   2. onContentSizeChange + onLayout both trigger scrollToEnd so the list
 *      never sticks at the top.
 *   3. Messages grouped by date with day-separator rows.
 *   4. Incoming rider messages batch-marked as read when screen is focused.
 *   5. Send button disabled + input restored on network failure.
 *   6. Keyboard avoidance works on both iOS (padding) and Android (height).
 *
 * Route params (expo-router useLocalSearchParams):
 *   chatId  : "order_{orderId}_chat"
 *   userId  : current user UID
 *   orderId : order ID (for header)
 *
 * Firestore schema – chats/{chatId}/messages/{msgId}:
 *   text        : string
 *   senderId    : string
 *   senderType  : "customer" | "rider"
 *   orderId     : string
 *   createdAt   : Timestamp
 *   read        : boolean
 * ─────────────────────────────────────────────────────────────────────────────
 */

import React, { useEffect, useState, useRef, useCallback, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  writeBatch,
  doc,
} from "firebase/firestore";
import { db } from "../../config/firebaseConfig";
import { sendChatMessage as sendChatMessageToDb } from "../../utils/chatService";

const BRAND = "#CF2526";
const GREEN = "#16A34A";
const { width: SCREEN_W } = Dimensions.get("window");

// ─── COMPONENT ────────────────────────────────────────────────────────────────

const OrderChatScreen = () => {
  const router = useRouter();
  const { chatId, userId, orderId } = useLocalSearchParams();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [connError, setConnError] = useState(false);

  const flatListRef = useRef(null);

  // ── Scroll to latest ────────────────────────────────────────────────────────
  const scrollToBottom = useCallback((animated = true) => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated }), 80);
  }, []);

  // ── Batch-mark rider messages as read ──────────────────────────────────────
  const markRead = useCallback(async (msgs) => {
    if (!chatId) return;
    const unread = msgs.filter((m) => m.senderType === "rider" && !m.read);
    if (!unread.length) return;
    try {
      const batch = writeBatch(db);
      unread.forEach((m) => batch.update(doc(db, "chats", chatId, "messages", m.id), { read: true }));
      await batch.commit();
    } catch (e) { /* non-critical */ }
  }, [chatId]);

  // ── Real-time messages listener ─────────────────────────────────────────────
  useEffect(() => {
    if (!chatId) { setLoading(false); return; }
    setConnError(false);

    const q = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("createdAt", "asc")
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const msgs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setMessages(msgs);
        setLoading(false);
        scrollToBottom();
        markRead(msgs);
      },
      (err) => {
        console.error("[Chat] listener:", err.message);
        setLoading(false);
        setConnError(true);
      }
    );

    return () => unsub();
  }, [chatId, scrollToBottom, markRead]);

  // ── Send ─────────────────────────────────────────────────────────────────────
  const sendMessage = async () => {
    const text = input.trim();
    if (!text || !chatId || sending) return;
    setSending(true);
    setInput("");
    try {
      await sendChatMessageToDb({
        chatId,
        text,
        senderId: userId || "customer",
        senderType: "customer",
        orderId: orderId || null,
      });
      scrollToBottom();
    } catch (err) {
      console.error("[Chat] send:", err.message);
      setInput(text); // restore
    } finally {
      setSending(false);
    }
  };

  // ── Group messages by date ──────────────────────────────────────────────────
  const listData = useMemo(() => {
    const result = [];
    let lastDate = null;
    messages.forEach((msg) => {
      const d = msg.createdAt?.seconds
        ? new Date(msg.createdAt.seconds * 1000)
        : null;
      if (d) {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        let label;
        if (d.toDateString() === today.toDateString()) label = "Today";
        else if (d.toDateString() === yesterday.toDateString()) label = "Yesterday";
        else label = d.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });

        if (label !== lastDate) {
          result.push({ _type: "sep", _id: `sep_${label}_${d.getTime()}`, label });
          lastDate = label;
        }
      }
      result.push({ ...msg, _type: "msg" });
    });
    return result;
  }, [messages]);

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={s.root} edges={["top", "left", "right"]}>
      <StatusBar barStyle="light-content" backgroundColor={BRAND} />

      {/* ═══════════ HEADER ═══════════ */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.headerBack} activeOpacity={0.75}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={s.headerAvatar}>
          <Text style={{ fontSize: 18 }}>🛵</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>Rider Chat</Text>
          <View style={s.headerSubRow}>
            <View style={s.onlineDot} />
            <Text style={s.headerSub}>
              {connError ? "Reconnecting…" : "Online"} · #{orderId?.slice(-6)?.toUpperCase()}
            </Text>
          </View>
        </View>

        {messages.length > 0 && (
          <View style={s.msgCountChip}>
            <Ionicons name="chatbubble-ellipses-outline" size={11} color={BRAND} style={{ marginRight: 3 }} />
            <Text style={s.msgCountTxt}>{messages.length}</Text>
          </View>
        )}
      </View>

      {/* ═══════════ BODY ═══════════ */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        {loading ? (
          <View style={s.centered}>
            <ActivityIndicator size="large" color={BRAND} />
            <Text style={s.centeredTxt}>Loading messages…</Text>
          </View>
        ) : connError ? (
          <View style={s.centered}>
            <Ionicons name="wifi-outline" size={52} color="#d1d5db" />
            <Text style={s.centeredTitle}>Connection error</Text>
            <Text style={s.centeredSub}>Check your internet and try again</Text>
          </View>
        ) : messages.length === 0 ? (
          <View style={s.centered}>
            <View style={s.emptyIcon}>
              <Ionicons name="chatbubbles-outline" size={52} color="#d1d5db" />
            </View>
            <Text style={s.centeredTitle}>No messages yet</Text>
            <Text style={s.centeredSub}>Start chatting with your rider below</Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={listData}
            keyExtractor={(item) => item._id || item.id}
            contentContainerStyle={s.listContent}
            showsVerticalScrollIndicator={false}
            /* FIX: scroll to end on both size-change and layout */
            onContentSizeChange={() => scrollToBottom(false)}
            onLayout={() => scrollToBottom(false)}
            renderItem={({ item, index }) => {
              // ── Date separator ──
              if (item._type === "sep") {
                return (
                  <View style={s.dateSep}>
                    <View style={s.dateLine} />
                    <Text style={s.dateTxt}>{item.label}</Text>
                    <View style={s.dateLine} />
                  </View>
                );
              }

              // ── Message bubble ──
              const isMe = item.senderType === "customer";
              const isRider = item.senderType === "rider";

              // Tail: last message in a consecutive group from same sender
              const nextItem = listData[index + 1];
              const isLastInGroup =
                !nextItem ||
                nextItem._type === "sep" ||
                nextItem.senderType !== item.senderType;

              return (
                <View style={{ marginVertical: 2, alignItems: isMe ? "flex-end" : "flex-start" }}>
                  {/* Rider label on first of group */}
                  {isRider && (
                    <View style={s.riderLabel}>
                      <Text style={s.riderLabelTxt}>🛵 Rider</Text>
                    </View>
                  )}

                  <View style={[
                    s.bubble,
                    isMe
                      ? [s.bubbleMe, isLastInGroup && { borderBottomRightRadius: 4 }]
                      : [s.bubbleRider, isLastInGroup && { borderBottomLeftRadius: 4 }],
                  ]}>
                    <Text style={[s.bubbleTxt, { color: isMe ? "#fff" : "#111827" }]}>
                      {item.text}
                    </Text>

                    <View style={s.bubbleMeta}>
                      {item.createdAt?.seconds && (
                        <Text style={[s.bubbleTime, { color: isMe ? "rgba(255,255,255,0.65)" : "#9ca3af" }]}>
                          {new Date(item.createdAt.seconds * 1000)
                            .toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </Text>
                      )}
                      {/* Read receipt for customer messages */}
                      {isMe && (
                        <Ionicons
                          name={item.read ? "checkmark-done" : "checkmark"}
                          size={13}
                          color={item.read ? "#93c5fd" : "rgba(255,255,255,0.5)"}
                          style={{ marginLeft: 4 }}
                        />
                      )}
                    </View>
                  </View>
                </View>
              );
            }}
          />
        )}

        {/* ═══════════ INPUT BAR ═══════════ */}
        <View style={s.inputBar}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Type a message…"
            placeholderTextColor="#9ca3af"
            multiline
            style={s.input}
            onSubmitEditing={sendMessage}
            blurOnSubmit={false}
            returnKeyType="send"
            enablesReturnKeyAutomatically
          />

          <TouchableOpacity
            onPress={sendMessage}
            disabled={!input.trim() || sending}
            style={[s.sendBtn, { opacity: input.trim() && !sending ? 1 : 0.4 }]}
            activeOpacity={0.8}
          >
            {sending
              ? <ActivityIndicator size={18} color="#fff" />
              : <Ionicons name="send" size={18} color="#fff" />
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// ─── STYLESHEET ───────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F9FAFB" },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: BRAND,
    gap: 10,
  },
  headerBack: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  headerAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center", justifyContent: "center",
  },
  headerTitle: { color: "#fff", fontSize: 16, fontWeight: "700" },
  headerSubRow: { flexDirection: "row", alignItems: "center", marginTop: 2 },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#4ade80", marginRight: 5 },
  headerSub: { color: "rgba(255,255,255,0.75)", fontSize: 12 },
  msgCountChip: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  msgCountTxt: { fontSize: 12, fontWeight: "700", color: BRAND },

  // States
  centered: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 },
  centeredTxt: { fontSize: 13, color: "#9ca3af", marginTop: 12 },
  centeredTitle: { fontSize: 16, fontWeight: "700", color: "#374151", marginTop: 12 },
  centeredSub: { fontSize: 13, color: "#9ca3af", textAlign: "center", marginTop: 6, lineHeight: 20 },
  emptyIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: "#f3f4f6", alignItems: "center", justifyContent: "center" },

  // List
  listContent: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 8 },

  // Date separator
  dateSep: { flexDirection: "row", alignItems: "center", marginVertical: 14 },
  dateLine: { flex: 1, height: 1, backgroundColor: "#e5e7eb" },
  dateTxt: { fontSize: 11, color: "#9ca3af", fontWeight: "600", marginHorizontal: 10 },

  // Rider label
  riderLabel: { marginLeft: 4, marginBottom: 2 },
  riderLabelTxt: { fontSize: 11, fontWeight: "600", color: "#6b7280" },

  // Bubbles
  bubble: {
    maxWidth: SCREEN_W * 0.74,
    paddingHorizontal: 14,
    paddingTop: 9,
    paddingBottom: 7,
    borderRadius: 18,
  },
  bubbleMe: {
    backgroundColor: BRAND,
    borderBottomRightRadius: 18,
    elevation: 2,
    shadowColor: BRAND,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  bubbleRider: {
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 18,
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 3,
    borderWidth: 1,
    borderColor: "#f3f4f6",
  },
  bubbleTxt: { fontSize: 15, lineHeight: 21 },
  bubbleMeta: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", marginTop: 4 },
  bubbleTime: { fontSize: 10 },

  // Input bar
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: Platform.OS === "ios" ? 11 : 9,
    fontSize: 15,
    maxHeight: 110,
    color: "#111",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: BRAND,
    alignItems: "center", justifyContent: "center",
    elevation: 3,
    shadowColor: BRAND,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
});

export default OrderChatScreen;