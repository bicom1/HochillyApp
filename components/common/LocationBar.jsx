import React from "react";
import { View, Text, Image, TouchableOpacity } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocation } from "../../store/locationContext";
import homelocationicon from "../../assets/images/homelocationicon.png";

export default function LocationBar({ variant = "dark" }) {
  const { getDisplayInfo, openLocationModal, orderType } = useLocation();
  const info = getDisplayInfo();
  const isDark = variant === "dark";
  const isPickup = orderType === "pickup";

  const content = (
    <>
      <Image
        source={homelocationicon}
        className="w-7 h-7 mr-1"
        resizeMode="contain"
        style={{ tintColor: isDark ? "#FFFFFF" : "#CF2526" }}
      />
      <View className="flex-1 pr-1">
        <Text
          className={`font-bold text-sm ${isDark ? "text-white" : "text-gray-900"}`}
          numberOfLines={1}
        >
          {info.title}
        </Text>
        <Text
          className={`text-xs ${isDark ? "text-white/95" : "text-gray-600"}`}
          numberOfLines={2}
        >
          {info.subtitle}
        </Text>
      </View>
      {!isPickup && (
        <Ionicons
          name="chevron-down"
          size={16}
          color={isDark ? "#fff" : "#CF2526"}
          style={{ marginRight: 4 }}
        />
      )}
    </>
  );

  if (isPickup) {
    return <View className="flex-row items-center flex-1">{content}</View>;
  }

  return (
    <TouchableOpacity
      onPress={openLocationModal}
      className="flex-row items-center flex-1"
      activeOpacity={0.75}
    >
      {content}
    </TouchableOpacity>
  );
}
