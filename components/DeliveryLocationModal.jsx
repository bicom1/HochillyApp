import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocation } from "../store/locationContext";
import { useToast } from "../store/toastContext";
import { Fonts } from "../constants/Typography";

export default function DeliveryLocationModal({ visible, onClose }) {
  const {
    selectedType,
    home,
    office,
    selectType,
    updateHome,
    updateOffice,
    refreshGpsLocation,
    loadingGps,
    gpsAddress,
  } = useLocation();
  const { showSuccess, showError } = useToast();

  const [editMode, setEditMode] = useState(null);
  const [draft, setDraft] = useState({ address: "", phone: "" });

  const startEdit = (type) => {
    const src = type === "office" ? office : home;
    setDraft({ address: src.address, phone: src.phone });
    setEditMode(type);
  };

  const saveEdit = async () => {
    if (editMode === "office") await updateOffice(draft);
    else await updateHome(draft);
    setEditMode(null);
    showSuccess("Address updated");
  };

  const useGps = async () => {
    const res = await refreshGpsLocation();
    if (res.ok) {
      await selectType("gps");
      showSuccess("Using your current location");
      onClose?.();
    } else {
      showError(res.error || "Could not get GPS");
    }
  };

  const pick = async (type) => {
    await selectType(type);
    showSuccess(type === "office" ? "Office address selected" : "Home address selected");
    onClose?.();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/50">
        <View className="bg-white rounded-t-3xl max-h-[85%]">
          <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-100">
            <Text style={{ fontFamily: Fonts.Poppins.Medium, fontSize: 18 }}>Delivery location</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={26} color="#111" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
            <TouchableOpacity
              onPress={() => pick("home")}
              className={`p-4 rounded-xl border mb-3 ${selectedType === "home" ? "border-[#CF2526] bg-[#FFF5F5]" : "border-gray-200"}`}
            >
              <View className="flex-row justify-between">
                <Text style={{ fontFamily: Fonts.Poppins.Medium, fontSize: 15 }}>🏠 Home</Text>
                {selectedType === "home" ? (
                  <Ionicons name="checkmark-circle" size={22} color="#CF2526" />
                ) : null}
              </View>
              <Text style={{ color: "#666", marginTop: 4, fontSize: 13 }}>{home.address}</Text>
              <TouchableOpacity onPress={() => startEdit("home")} className="mt-2">
                <Text style={{ color: "#CF2526", fontSize: 13, fontWeight: "600" }}>Edit</Text>
              </TouchableOpacity>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => pick("office")}
              className={`p-4 rounded-xl border mb-3 ${selectedType === "office" ? "border-[#CF2526] bg-[#FFF5F5]" : "border-gray-200"}`}
            >
              <View className="flex-row justify-between">
                <Text style={{ fontFamily: Fonts.Poppins.Medium, fontSize: 15 }}>🏢 Office</Text>
                {selectedType === "office" ? (
                  <Ionicons name="checkmark-circle" size={22} color="#CF2526" />
                ) : null}
              </View>
              <Text style={{ color: "#666", marginTop: 4, fontSize: 13 }}>{office.address}</Text>
              <TouchableOpacity onPress={() => startEdit("office")} className="mt-2">
                <Text style={{ color: "#CF2526", fontSize: 13, fontWeight: "600" }}>Edit</Text>
              </TouchableOpacity>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={useGps}
              disabled={loadingGps}
              className={`p-4 rounded-xl border mb-3 ${selectedType === "gps" ? "border-[#CF2526] bg-[#FFF5F5]" : "border-gray-200"}`}
            >
              <View className="flex-row items-center justify-between">
                <Text style={{ fontFamily: Fonts.Poppins.Medium, fontSize: 15 }}>📍 Use current GPS</Text>
                {loadingGps ? (
                  <ActivityIndicator color="#CF2526" />
                ) : selectedType === "gps" ? (
                  <Ionicons name="checkmark-circle" size={22} color="#CF2526" />
                ) : null}
              </View>
              {gpsAddress ? (
                <Text style={{ color: "#666", marginTop: 4, fontSize: 13 }}>{gpsAddress}</Text>
              ) : (
                <Text style={{ color: "#999", marginTop: 4, fontSize: 12 }}>
                  Tap to detect your location
                </Text>
              )}
            </TouchableOpacity>

            {editMode ? (
              <View className="mt-2 p-4 bg-gray-50 rounded-xl border border-gray-200">
                <Text style={{ fontFamily: Fonts.Poppins.Medium, marginBottom: 8 }}>
                  Edit {editMode === "office" ? "office" : "home"}
                </Text>
                <TextInput
                  value={draft.address}
                  onChangeText={(t) => setDraft((d) => ({ ...d, address: t }))}
                  placeholder="Street address"
                  className="border border-gray-200 rounded-lg px-3 py-2 mb-2 bg-white"
                />
                <TextInput
                  value={draft.phone}
                  onChangeText={(t) => setDraft((d) => ({ ...d, phone: t }))}
                  placeholder="Phone"
                  keyboardType="phone-pad"
                  className="border border-gray-200 rounded-lg px-3 py-2 mb-3 bg-white"
                />
                <View className="flex-row gap-2">
                  <TouchableOpacity
                    onPress={() => setEditMode(null)}
                    className="flex-1 py-3 rounded-lg border border-gray-300 items-center"
                  >
                    <Text>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={saveEdit}
                    className="flex-1 py-3 rounded-lg bg-[#CF2526] items-center"
                  >
                    <Text style={{ color: "#fff", fontWeight: "700" }}>Save</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
