import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocation, PICKUP_ADDRESS } from "../../store/locationContext";
import { useToast } from "../../store/toastContext";

export default function AddressEditModal({ visible, onClose, locationType }) {
  const { locations, updateLocation, updatePickupAddress, pickupAddress, requestCurrentLocation } =
    useLocation();
  const { showSuccess, showError } = useToast();
  const [address, setAddress] = useState("");
  const [loadingPin, setLoadingPin] = useState(false);

  const isPickup = locationType === "pickup";
  const type = locationType || "home";
  const label = isPickup ? "Take Away" : type === "home" ? "Home" : "Office";

  useEffect(() => {
    if (!visible) return;
    if (isPickup) {
      setAddress(pickupAddress || PICKUP_ADDRESS);
    } else if (locations[type]) {
      setAddress(locations[type].address || "");
    }
  }, [visible, type, locations, isPickup, pickupAddress]);

  const handleSave = async () => {
    if (!address.trim()) {
      showError("Please enter your address");
      return;
    }
    if (isPickup) {
      await updatePickupAddress(address.trim());
    } else {
      await updateLocation(type, { address: address.trim() });
    }
    showSuccess(`${label} address saved`);
    onClose();
  };

  const handleUsePin = async () => {
    if (isPickup) {
      showError("Use the address field to set pickup location");
      return;
    }
    setLoadingPin(true);
    try {
      const resolved = await requestCurrentLocation(type);
      setAddress(resolved || locations[type].address);
      showSuccess("Location pinned on map");
    } catch {
      showError("Could not get your location. Enable GPS and try again.");
    } finally {
      setLoadingPin(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-3xl px-5 pt-5 pb-8">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-xl font-bold text-gray-900">Edit {label}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={26} color="#666" />
            </TouchableOpacity>
          </View>

          <Text className="text-gray-700 font-semibold mb-2">
            {isPickup ? "Pickup address" : "Delivery address"}
          </Text>
          <TextInput
            className="border border-gray-300 rounded-xl px-4 py-3 text-gray-900 min-h-[90px]"
            placeholder={isPickup ? "Restaurant pickup point" : "House / Street / Sector"}
            placeholderTextColor="#9CA3AF"
            multiline
            textAlignVertical="top"
            value={address}
            onChangeText={setAddress}
          />

          {!isPickup && (
            <TouchableOpacity
              onPress={handleUsePin}
              disabled={loadingPin}
              className="flex-row items-center justify-center mt-4 py-3 rounded-xl border border-dashed border-[#CF2526]"
            >
              {loadingPin ? (
                <ActivityIndicator color="#CF2526" />
              ) : (
                <>
                  <Ionicons name="location" size={20} color="#CF2526" />
                  <Text className="text-[#CF2526] font-semibold ml-2">Use my current location</Text>
                </>
              )}
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={handleSave}
            className="bg-[#CF2526] py-4 rounded-2xl mt-5 items-center"
          >
            <Text className="text-white font-bold text-base">Save address</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
