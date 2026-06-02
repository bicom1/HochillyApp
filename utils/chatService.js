import {
  collection,
  addDoc,
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";

export const ensureChatRoom = async (chatId, orderId, userId) => {
  if (!chatId) return;
  await setDoc(
    doc(db, "chats", chatId),
    {
      orderId: orderId || null,
      userId: userId || "guest",
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
};

export const sendChatMessage = async ({
  chatId,
  text,
  senderId,
  senderType = "customer",
  orderId,
}) => {
  if (!chatId || !text?.trim()) throw new Error("Invalid chat message");

  await ensureChatRoom(chatId, orderId, senderId);

  return addDoc(collection(db, "chats", chatId, "messages"), {
    text: text.trim(),
    senderId: senderId || "customer",
    senderType,
    orderId: orderId || null,
    createdAt: serverTimestamp(),
    read: false,
  });
};
