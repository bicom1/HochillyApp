import { View, Text, TouchableOpacity, ScrollView, Image } from "react-native";
import React from "react";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { getOrderItemImage } from "../../utils/cartHelpers";

const PaymentConfirm = () => {
  const router = useRouter();
  const { order } = useLocalSearchParams();
  const orderData = order ? JSON.parse(order) : null;

  if (!orderData) return null;

  const orderDate = new Date(orderData.createdAt);
  const date = orderDate.toLocaleDateString("en-PK", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const time = orderDate.toLocaleTimeString("en-PK", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const handleDonePress = () => {
    router.push({
      pathname: "./DeliveryTracker",
      params: { order: JSON.stringify(orderData) },
    });
  };

  const handleViewCart = () => {
    router.push("/(tabs)/favorites");
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]">
      <View className="px-5 pt-4 pb-3 border-b border-dashed border-gray-300 bg-white">
        <View className="items-center justify-center">
          <TouchableOpacity
            onPress={() => router.back()}
            className="absolute left-0 bg-gray-100 p-2 rounded-full"
          >
            <Ionicons name="chevron-back" size={20} color="#000" />
          </TouchableOpacity>
          <Text className="text-xl font-bold">Order confirmed</Text>
        </View>
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="mx-5 mt-8 bg-white rounded-3xl px-6 pb-8 pt-14">
          <View className="items-center absolute -top-10 left-0 right-0">
            <View className="bg-[#CF2526] w-20 h-20 rounded-full items-center justify-center">
              <Ionicons name="checkmark" size={40} color="white" />
            </View>
          </View>

          <Text className="text-2xl font-bold text-center mt-4">Thank You!</Text>
          <Text className="text-gray-400 text-center mb-2">
            {orderData.orderNumber || "Order placed"}
          </Text>
          <Text className="text-gray-500 text-center text-sm mb-6">
            {date} · {time}
          </Text>

          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="cash" size={28} color="#CF2526" />
              <View className="ml-3">
                <Text className="font-bold text-lg">{orderData.paymentMethod}</Text>
              </View>
            </View>
          </View>

          <View className="border-t border-dashed border-gray-300 mb-4" />

          <Text className="font-bold text-gray-800 mb-3">Items ordered</Text>
          {(orderData.items || []).map((item, idx) => (
            <View
              key={`${item.id}_${idx}`}
              className="flex-row items-center py-3 border-b border-gray-100"
            >
              <Image
                source={getOrderItemImage(item)}
                className="w-16 h-16 rounded-xl"
                resizeMode="cover"
              />
              <View className="flex-1 ml-3">
                <Text className="font-semibold text-gray-900" numberOfLines={2}>
                  {item.name}
                </Text>
                <Text className="text-gray-500 text-xs mt-1">
                  Qty {item.quantity || 1} × Rs. {Number(item.price || 0).toFixed(0)}
                </Text>
              </View>
              <Text className="font-bold text-[#CF2526]">
                Rs. {((item.price || 0) * (item.quantity || 1)).toFixed(0)}
              </Text>
            </View>
          ))}

          <View className="border-t border-dashed border-gray-300 mt-2 pt-4">
            <View className="flex-row justify-between py-2">
              <Text className="text-gray-500">Delivery to</Text>
              <Text className="font-bold text-right flex-1 ml-4" numberOfLines={3}>
                {orderData.address || "—"}
              </Text>
            </View>
            <View className="flex-row justify-between py-2">
              <Text className="text-gray-500">Total</Text>
              <Text className="font-bold text-lg text-[#CF2526]">
                Rs. {Number(orderData.totalAmount || 0).toFixed(0)}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleViewCart}
            className="border-2 border-[#CF2526] rounded-full mt-6 py-3 items-center"
          >
            <Text className="text-[#CF2526] font-bold">See your order in Cart</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleDonePress}
            className="bg-[#CF2526] rounded-full mt-3 items-center py-4"
          >
            <Text className="text-white text-lg font-bold">Track delivery</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default PaymentConfirm;
