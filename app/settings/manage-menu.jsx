import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
  ScrollView,
  Switch,
  Image,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { collection, query, onSnapshot, doc, updateDoc, deleteDoc, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../config/firebaseConfig";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { categories } from "../../config/menuItems";
import { useRoleGuard } from "../../hooks/useRoleGuard";
import { getImage, imageMap } from "../../utils/imageMap";
import { uploadMenuImageFromUri } from "../../utils/menuImageUpload";

const BRAND = "#CF2526";
const LOCAL_KEYS = Object.keys(imageMap);

const emptyForm = () => ({
  name: "",
  price: "",
  description: "",
  category: categories[1]?.id || "biryani",
  imageUrl: "",
  imageAsset: "",
  galleryUri: "",
  isAvailable: true,
});

export default function ManageMenu() {
  const router = useRouter();
  const { ready } = useRoleGuard("admin");
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm());
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageTab, setImageTab] = useState("url");

  useEffect(() => {
    if (!ready) return;
    const q = query(collection(db, "menu"));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() }));
        list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        setMenuItems(list);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, [ready]);

  const openAddModal = () => {
    setEditingId(null);
    setFormData(emptyForm());
    setImageTab("url");
    setModalVisible(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    const url =
      typeof item.image === "string" && item.image.startsWith("http") ? item.image : "";
    setFormData({
      name: item.name || "",
      price: item.price ? String(item.price) : "",
      description: item.description || "",
      category: item.category || "biryani",
      imageUrl: url,
      imageAsset: item.imageAsset || "",
      galleryUri: url || "",
      isAvailable: item.isAvailable !== false,
    });
    setImageTab(item.imageAsset ? "local" : url ? "url" : "gallery");
    setModalVisible(true);
  };

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Allow photo access to upload menu images.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      setFormData((f) => ({
        ...f,
        galleryUri: result.assets[0].uri,
        imageUrl: "",
        imageAsset: "",
      }));
      setImageTab("gallery");
    }
  };

  const previewSource = () => {
    if (formData.galleryUri && imageTab === "gallery") return { uri: formData.galleryUri };
    if (formData.imageUrl && imageTab === "url") return { uri: formData.imageUrl };
    if (formData.imageAsset && imageTab === "local") {
      const img = getImage(formData.imageAsset);
      if (img) return img;
    }
    return null;
  };

  const handleSave = async () => {
    if (!formData.name?.trim() || !formData.price?.trim()) {
      Alert.alert("Required", "Name and price are required.");
      return;
    }

    setUploadingImage(true);
    try {
      let image = null;
      let imageAsset = null;

      if (imageTab === "gallery" && formData.galleryUri) {
        if (formData.galleryUri.startsWith("http")) {
          image = formData.galleryUri;
        } else {
          image = await uploadMenuImageFromUri(formData.galleryUri);
        }
      } else if (imageTab === "url" && formData.imageUrl?.trim()) {
        image = formData.imageUrl.trim();
      } else if (imageTab === "local" && formData.imageAsset) {
        imageAsset = formData.imageAsset;
      }

      const payload = {
        name: formData.name.trim(),
        price: Number(formData.price),
        description: formData.description?.trim() || "",
        category: formData.category,
        image: image || null,
        imageAsset: imageAsset || null,
        isAvailable: formData.isAvailable,
        updatedAt: serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(doc(db, "menu", editingId), payload);
        Alert.alert("Saved", "Menu item updated.");
      } else {
        await addDoc(collection(db, "menu"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        Alert.alert("Saved", "Menu item added.");
      }
      setModalVisible(false);
    } catch (e) {
      console.error(e);
      Alert.alert("Error", e.message || "Could not save item.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDelete = (id, name) => {
    Alert.alert("Delete item", `Remove "${name}" from the menu?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteDoc(doc(db, "menu", id));
          } catch {
            Alert.alert("Error", "Could not delete.");
          }
        },
      },
    ]);
  };

  const toggleAvailability = async (id, current) => {
    try {
      await updateDoc(doc(db, "menu", id), { isAvailable: !current });
    } catch {
      Alert.alert("Error", "Could not update availability.");
    }
  };

  const resolveListImage = (item) => {
    if (item.image && typeof item.image === "string") return { uri: item.image };
    if (item.imageAsset) {
      const img = getImage(item.imageAsset);
      if (img) return img;
    }
    return null;
  };

  const filteredMenu = menuItems.filter(
    (item) =>
      (item.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.category || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderItem = ({ item }) => {
    const available = item.isAvailable !== false;
    const src = resolveListImage(item);
    return (
      <View style={styles.rowCard}>
        <View style={styles.rowThumb}>
          {src ? (
            <Image source={src} style={styles.rowThumbImg} resizeMode="cover" />
          ) : (
            <Ionicons name="fast-food-outline" size={24} color="#9CA3AF" />
          )}
        </View>
        <View style={styles.rowBody}>
          <Text style={styles.rowName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.rowCat}>{item.category}</Text>
          <Text style={styles.rowPrice}>Rs. {Number(item.price || 0).toFixed(0)}</Text>
        </View>
        <View style={styles.rowActions}>
          <View style={styles.stockRow}>
            <Text style={styles.stockLabel}>{available ? "In stock" : "Hidden"}</Text>
            <Switch
              value={available}
              onValueChange={() => toggleAvailability(item.id, available)}
              trackColor={{ false: "#D1D5DB", true: "#FCA5A5" }}
              thumbColor={available ? BRAND : "#f4f3f4"}
            />
          </View>
          <View style={styles.rowBtnRow}>
            <TouchableOpacity style={styles.editBtn} onPress={() => openEditModal(item)}>
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.delBtn} onPress={() => handleDelete(item.id, item.name)}>
              <Text style={styles.delBtnText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  if (!ready) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={BRAND} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={22} color="#111" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Manage menu</Text>
          <Text style={styles.headerSub}>{menuItems.length} items</Text>
        </View>
        <TouchableOpacity onPress={openAddModal} style={styles.addBtn}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color="#9CA3AF" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search menu…"
          placeholderTextColor="#9CA3AF"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <Ionicons name="close-circle" size={18} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={BRAND} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredMenu}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listPad}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="restaurant-outline" size={48} color={BRAND} />
              <Text style={styles.emptyTitle}>No items</Text>
              <TouchableOpacity style={styles.emptyAdd} onPress={openAddModal}>
                <Text style={styles.emptyAddText}>Add first item</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalSafe} edges={["top", "left", "right", "bottom"]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.headerBtn}>
              <Ionicons name="close" size={22} color="#111" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{editingId ? "Edit item" : "New item"}</Text>
            <View style={{ width: 40 }} />
          </View>

          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Preview</Text>
            <View style={styles.previewBox}>
              {previewSource() ? (
                <Image source={previewSource()} style={styles.previewImg} resizeMode="cover" />
              ) : (
                <Ionicons name="image-outline" size={40} color="#D1D5DB" />
              )}
            </View>

            <Text style={styles.label}>Image source</Text>
            <View style={styles.imgTabs}>
              {[
                { id: "url", label: "URL" },
                { id: "gallery", label: "Phone" },
                { id: "local", label: "App assets" },
              ].map((t) => (
                <TouchableOpacity
                  key={t.id}
                  onPress={() => setImageTab(t.id)}
                  style={[styles.imgTab, imageTab === t.id && styles.imgTabOn]}
                >
                  <Text style={[styles.imgTabText, imageTab === t.id && styles.imgTabTextOn]}>{t.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {imageTab === "url" && (
              <TextInput
                style={styles.input}
                placeholder="https://example.com/photo.jpg"
                placeholderTextColor="#9CA3AF"
                value={formData.imageUrl}
                onChangeText={(text) => setFormData({ ...formData, imageUrl: text, imageAsset: "", galleryUri: "" })}
                autoCapitalize="none"
              />
            )}

            {imageTab === "gallery" && (
              <TouchableOpacity style={styles.pickBtn} onPress={pickFromGallery}>
                <Ionicons name="images-outline" size={20} color={BRAND} />
                <Text style={styles.pickBtnText}>Choose from gallery</Text>
              </TouchableOpacity>
            )}

            {imageTab === "local" && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.localScroll}>
                {LOCAL_KEYS.map((key) => {
                  const selected = formData.imageAsset === key;
                  const src = getImage(key);
                  return (
                    <TouchableOpacity
                      key={key}
                      onPress={() =>
                        setFormData({ ...formData, imageAsset: key, imageUrl: "", galleryUri: "" })
                      }
                      style={[styles.localTile, selected && styles.localTileOn]}
                    >
                      {src ? (
                        <Image source={src} style={styles.localImg} resizeMode="cover" />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            <Text style={styles.label}>Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Item name"
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
            />

            <Text style={styles.label}>Price (Rs.) *</Text>
            <TextInput
              style={styles.input}
              placeholder="450"
              keyboardType="numeric"
              value={formData.price}
              onChangeText={(text) => setFormData({ ...formData, price: text })}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.inputMulti]}
              placeholder="Short description"
              multiline
              value={formData.description}
              onChangeText={(text) => setFormData({ ...formData, description: text })}
            />

            <Text style={styles.label}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
              {categories.slice(1).map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setFormData({ ...formData, category: cat.id })}
                  style={[styles.catChip, formData.category === cat.id && styles.catChipOn]}
                >
                  <Text style={[styles.catChipText, formData.category === cat.id && styles.catChipTextOn]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={[styles.saveBtn, uploadingImage && { opacity: 0.7 }]}
              onPress={handleSave}
              disabled={uploadingImage}
            >
              {uploadingImage ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.saveBtnText}>{editingId ? "Save changes" : "Add to menu"}</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F5F5F5" },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: { flex: 1, marginLeft: 12 },
  headerTitle: { fontSize: 20, fontWeight: "800", color: "#111" },
  headerSub: { fontSize: 12, color: "#6B7280", marginTop: 2 },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: BRAND,
    alignItems: "center",
    justifyContent: "center",
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginVertical: 12,
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 15, color: "#111" },
  listPad: { paddingHorizontal: 16, paddingBottom: 24 },
  rowCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#F0F0F0",
  },
  rowThumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  rowThumbImg: { width: 64, height: 64 },
  rowBody: { flex: 1, marginLeft: 12 },
  rowName: { fontSize: 15, fontWeight: "800", color: "#111" },
  rowCat: { fontSize: 11, color: "#9CA3AF", textTransform: "uppercase", marginTop: 2 },
  rowPrice: { fontSize: 14, fontWeight: "700", color: BRAND, marginTop: 4 },
  rowActions: { alignItems: "flex-end", justifyContent: "space-between" },
  stockRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  stockLabel: { fontSize: 10, color: "#6B7280" },
  rowBtnRow: { flexDirection: "row", gap: 6, marginTop: 8 },
  editBtn: { backgroundColor: "#EFF6FF", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  editBtnText: { color: "#2563EB", fontWeight: "700", fontSize: 11 },
  delBtn: { backgroundColor: "#FEE2E2", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  delBtnText: { color: "#DC2626", fontWeight: "700", fontSize: 11 },
  empty: { alignItems: "center", marginTop: 48 },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: "#6B7280", marginTop: 12 },
  emptyAdd: { marginTop: 16, backgroundColor: BRAND, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  emptyAddText: { color: "#fff", fontWeight: "700" },
  modalSafe: { flex: 1, backgroundColor: "#fff" },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  modalTitle: { fontSize: 17, fontWeight: "800", color: "#111" },
  modalScroll: { padding: 16, paddingBottom: 40 },
  label: { fontSize: 13, fontWeight: "700", color: "#374151", marginBottom: 8, marginTop: 8 },
  previewBox: {
    height: 140,
    borderRadius: 14,
    backgroundColor: "#F9FAFB",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  previewImg: { width: "100%", height: "100%" },
  imgTabs: { flexDirection: "row", gap: 8, marginBottom: 12 },
  imgTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
  },
  imgTabOn: { backgroundColor: BRAND },
  imgTabText: { fontWeight: "700", color: "#6B7280", fontSize: 13 },
  imgTabTextOn: { color: "#fff" },
  input: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#111",
    marginBottom: 4,
    backgroundColor: "#FAFAFA",
  },
  inputMulti: { minHeight: 80, textAlignVertical: "top" },
  pickBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: BRAND,
    borderStyle: "dashed",
    marginBottom: 8,
  },
  pickBtnText: { color: BRAND, fontWeight: "700" },
  localScroll: { marginBottom: 8 },
  localTile: {
    width: 72,
    height: 72,
    borderRadius: 10,
    marginRight: 8,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
  },
  localTileOn: { borderColor: BRAND },
  localImg: { width: 72, height: 72 },
  catScroll: { marginBottom: 12 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    marginRight: 8,
  },
  catChipOn: { backgroundColor: BRAND },
  catChipText: { fontWeight: "600", color: "#6B7280" },
  catChipTextOn: { color: "#fff" },
  saveBtn: {
    backgroundColor: BRAND,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 16,
  },
  saveBtnText: { color: "#fff", fontWeight: "800", fontSize: 16 },
});
