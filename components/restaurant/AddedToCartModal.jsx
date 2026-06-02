import React from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Image,
  Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Fonts } from "../../constants/Typography";

/**
 * Foodpanda-style sheet after adding to cart.
 */
export default function AddedToCartModal({
  visible,
  onClose,
  itemName,
  itemImage,
  quantity = 1,
  lineTotal,
  onContinueShopping,
  onViewCart,
  onCheckout,
  onBrowseSides,
  onViewAllMenu,
  showSidesOption = false,
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/50 justify-end" onPress={onClose}>
        <Pressable
          className="bg-white rounded-t-3xl px-5 pt-5 pb-8"
          onPress={(e) => e.stopPropagation()}
        >
          <View className="w-10 h-1 bg-gray-300 rounded-full self-center mb-4" />

          <View className="flex-row items-center mb-4">
            <View className="w-12 h-12 rounded-full bg-green-100 items-center justify-center mr-3">
              <Ionicons name="checkmark-circle" size={28} color="#16a34a" />
            </View>
            <View className="flex-1">
              <Text
                className="text-lg font-bold text-black"
                style={{ fontFamily: Fonts.Poppins.Regular }}
              >
                Added to cart
              </Text>
              <Text className="text-gray-500 text-sm" numberOfLines={2}>
                {quantity}x {itemName}
                {lineTotal != null ? ` · Rs. ${Number(lineTotal).toFixed(0)}` : ""}
              </Text>
            </View>
            {itemImage ? (
              <Image source={itemImage} className="w-14 h-14 rounded-xl" resizeMode="cover" />
            ) : null}
          </View>

          <TouchableOpacity
            onPress={onContinueShopping}
            className="bg-[#CF2526] py-4 rounded-2xl items-center mb-3"
            activeOpacity={0.85}
          >
            <Text className="text-white font-bold text-base">Continue shopping</Text>
          </TouchableOpacity>

          {showSidesOption && onBrowseSides ? (
            <TouchableOpacity
              onPress={onBrowseSides}
              className="border-2 border-[#CF2526] py-3.5 rounded-2xl items-center mb-3 flex-row justify-center"
              activeOpacity={0.85}
            >
              <Ionicons name="wine-outline" size={20} color="#CF2526" style={{ marginRight: 8 }} />
              <Text className="text-[#CF2526] font-bold text-base">Add drinks & sides</Text>
            </TouchableOpacity>
          ) : null}

          {onViewAllMenu ? (
            <TouchableOpacity
              onPress={onViewAllMenu}
              className="bg-gray-100 py-3.5 rounded-2xl items-center mb-3 flex-row justify-center"
              activeOpacity={0.85}
            >
              <Ionicons name="restaurant-outline" size={20} color="#333" style={{ marginRight: 8 }} />
              <Text className="text-gray-800 font-semibold text-base">Browse full menu</Text>
            </TouchableOpacity>
          ) : null}

          <View className="flex-row gap-3 mt-1">
            <TouchableOpacity
              onPress={onViewCart}
              className="flex-1 bg-gray-100 py-3.5 rounded-2xl items-center flex-row justify-center"
              activeOpacity={0.85}
            >
              <Ionicons name="cart-outline" size={20} color="#CF2526" />
              <Text className="text-[#CF2526] font-bold ml-2">View cart</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onCheckout}
              className="flex-1 border border-gray-300 py-3.5 rounded-2xl items-center"
              activeOpacity={0.85}
            >
              <Text className="text-gray-800 font-bold">Checkout</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
