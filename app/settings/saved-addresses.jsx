import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  Keyboard,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import ScreenHeader from "../../components/common/ScreenHeader";
import {
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  updateDoc,
  doc,
  query,
  where,
} from "firebase/firestore";
import { db } from "../../config/firebaseConfig";

// Brand palette kept consistent with the rest of the app
const COLORS = {
  primary: "#CF2526",
  primaryDark: "#A61E1F",
  accent: "#f49b33",
  edit: "#2E7D32",
  editBg: "#E8F5E9",
  delete: "#D32F2F",
  deleteBg: "#FDECEA",
  textPrimary: "#1C1C1E",
  textSecondary: "#7A7A7E",
  border: "#EDEDED",
  surface: "#FFFFFF",
  background: "#F7F7F8",
};

const FIELD_CONFIG = [
  { key: "fullName", label: "Full Name", icon: "person-outline", keyboardType: "default" },
  { key: "phoneNumber", label: "Phone Number", icon: "call-outline", keyboardType: "phone-pad" },
  { key: "address", label: "Address", icon: "location-outline", keyboardType: "default" },
  { key: "city", label: "City", icon: "business-outline", keyboardType: "default" },
  { key: "postalCode", label: "Postal Code", icon: "mail-outline", keyboardType: "number-pad" },
];

const SavedAddresses = () => {
  const router = useRouter();

  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [userEmail, setUserEmail] = useState(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const [formData, setFormData] = useState({
    fullName: "",
    phoneNumber: "",
    address: "",
    city: "",
    postalCode: "",
  });

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (userEmail) fetchAddresses();
  }, [userEmail]);

  // Track the keyboard's height so the modal sheet can resize to always
  // sit fully above it -- on both iOS and Android -- instead of letting
  // the last fields (city / postal code) end up hidden underneath it.
  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const loadUser = async () => {
    const email = await AsyncStorage.getItem("userEmail");
    setUserEmail(email);
  };

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      const q = query(
        collection(db, "savedAddresses"),
        where("userEmail", "==", userEmail)
      );
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setAddresses(list);
    } catch (e) {
      Alert.alert("Error", "Failed to load addresses. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      fullName: "",
      phoneNumber: "",
      address: "",
      city: "",
      postalCode: "",
    });
    setEditingAddress(null);
  };

  const closeModal = () => {
    Keyboard.dismiss();
    setShowModal(false);
    resetForm();
  };

  const handleSave = async () => {
    if (!formData.fullName || !formData.address || !formData.city || !formData.postalCode) {
      Alert.alert("Missing Information", "Please fill in all required fields.");
      return;
    }

    try {
      setSaving(true);

      if (editingAddress) {
        await updateDoc(doc(db, "savedAddresses", editingAddress.id), formData);
      } else {
        await addDoc(collection(db, "savedAddresses"), {
          userEmail,
          ...formData,
          createdAt: new Date(),
        });
      }

      Keyboard.dismiss();
      setShowModal(false);
      resetForm();
      fetchAddresses();
    } catch {
      Alert.alert("Error", "Failed to save address. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id) => {
    Alert.alert(
      "Delete Address",
      "Are you sure you want to delete this address? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDoc(doc(db, "savedAddresses", id));
              fetchAddresses();
            } catch {
              Alert.alert("Error", "Failed to delete address. Please try again.");
            }
          },
        },
      ]
    );
  };

  const editAddress = (a) => {
    setEditingAddress(a);
    setFormData(a);
    setShowModal(true);
  };

  if (!userEmail) {
    return (
      <SafeAreaView style={styles.signInContainer}>
        <View style={styles.signInIconCircle}>
          <Ionicons name="location-outline" size={36} color={COLORS.primary} />
        </View>
        <Text style={styles.signInTitle}>Sign in to view addresses</Text>
        <Text style={styles.signInSubtitle}>
          Save your delivery addresses for a faster checkout experience.
        </Text>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push("/(auth)/signin")}
          style={styles.signInButton}
        >
          <Text style={styles.signInButtonText}>Sign In</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // Shrink the sheet while the keyboard is open so it never gets clipped
  // off the top of the screen, and lift it by the keyboard's height so
  // nothing ends up hidden underneath it.
  const sheetDynamicStyle = {
    marginBottom: keyboardHeight,
    maxHeight: keyboardHeight > 0 ? "60%" : "85%",
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <ScreenHeader title="Saved Addresses" />

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {addresses.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="location-outline" size={44} color="#C7C7CC" />
              <Text style={styles.emptyTitle}>No saved addresses yet</Text>
              <Text style={styles.emptySubtitle}>
                Add an address to speed up your future orders.
              </Text>
            </View>
          ) : (
            addresses.map((a) => (
              <View key={a.id} style={styles.card}>
                {/* Name row: avatar + name + edit/delete actions all aligned together */}
                <View style={styles.nameRow}>
                  <View style={styles.avatarCircle}>
                    <Ionicons name="location-sharp" size={16} color={COLORS.primary} />
                  </View>

                  <Text style={styles.cardName} numberOfLines={1}>
                    {a.fullName || ""}
                  </Text>

                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => editAddress(a)}
                      style={[styles.iconButton, { backgroundColor: COLORS.editBg }]}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="create-outline" size={17} color={COLORS.edit} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => handleDelete(a.id)}
                      style={[styles.iconButton, { backgroundColor: COLORS.deleteBg }]}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="trash-bin-outline" size={16} color={COLORS.delete} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Details */}
                <View style={styles.cardBody}>
                  {a.phoneNumber ? (
                    <View style={styles.metaRow}>
                      <Ionicons name="call-outline" size={13} color={COLORS.textSecondary} />
                      <Text style={styles.metaText}>{a.phoneNumber}</Text>
                    </View>
                  ) : null}
                  <View style={styles.metaRow}>
                    <Ionicons name="home-outline" size={13} color={COLORS.textSecondary} />
                    <Text style={[styles.metaText, { flex: 1 }]} numberOfLines={2}>
                      {a.address || ""}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Ionicons name="map-outline" size={13} color={COLORS.textSecondary} />
                    <Text style={styles.metaText}>
                      {a.city || ""}
                      {a.city && a.postalCode ? ", " : ""}
                      {a.postalCode || ""}
                    </Text>
                  </View>
                </View>
              </View>
            ))
          )}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              resetForm();
              setShowModal(true);
            }}
            style={styles.addButton}
          >
            <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
            <Text style={styles.addButtonText}>Add New Address</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* MODAL */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent
        onRequestClose={closeModal}
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={closeModal}
          />
          <View style={[styles.modalSheet, sheetDynamicStyle]}>
            <View style={styles.dragHandle} />

            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingAddress ? "Edit Address" : "Add Address"}
              </Text>
              <TouchableOpacity
                onPress={closeModal}
                style={styles.closeButton}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 8 }}
            >
              {FIELD_CONFIG.map((field) => (
                <View key={field.key} style={styles.inputWrapper}>
                  <Ionicons
                    name={field.icon}
                    size={18}
                    color={COLORS.textSecondary}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    placeholder={field.label}
                    placeholderTextColor="#9A9A9E"
                    value={formData[field.key] || ""}
                    onChangeText={(t) =>
                      setFormData({ ...formData, [field.key]: t })
                    }
                    keyboardType={field.keyboardType}
                    returnKeyType="next"
                    style={styles.input}
                  />
                </View>
              ))}

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleSave}
                disabled={saving}
                style={[styles.saveButton, saving && { opacity: 0.7 }]}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingAddress ? "Update Address" : "Save Address"}
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const shadow = Platform.select({
  ios: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  android: {
    elevation: 3,
  },
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },

  // Empty state
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.textPrimary,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: "center",
    paddingHorizontal: 32,
  },

  // Card
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    ...shadow,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#FDECEA",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  cardName: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginLeft: 8,
  },
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 10,
  },
  cardBody: {
    gap: 6,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  metaText: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    marginLeft: 6,
  },

  // Add button
  addButton: {
    flexDirection: "row",
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 4,
    ...shadow,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15.5,
    marginLeft: 8,
  },

  // Sign-in gate
  signInContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  signInIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#FDECEA",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  signInTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
    textAlign: "center",
  },
  signInSubtitle: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 19,
  },
  signInButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 12,
  },
  signInButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: Platform.OS === "ios" ? 28 : 20,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E0E0E0",
    alignSelf: "center",
    marginBottom: 12,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F2F2F3",
    justifyContent: "center",
    alignItems: "center",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: Platform.OS === "ios" ? 14 : 11,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 4,
    marginBottom: 8,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15.5,
  },
});

export default SavedAddresses;