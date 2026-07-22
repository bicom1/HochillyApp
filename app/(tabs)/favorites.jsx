import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
} from "react-native";
import React, { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useCart } from "../../store/cartContext";
import { useToast } from "../../store/toastContext";
import { getCartItemImage, getOrderItemImage } from "../../utils/cartHelpers";
import ScreenHeader from "../../components/common/ScreenHeader";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { auth } from "../../config/firebaseConfig";

const formatDateTime = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const CartItemImage = ({ item }) => {
  const [failed, setFailed] = useState(false);
  const source = failed
    ? require("../../assets/images/logo.png")
    : getCartItemImage(item);
  return (
    <Image
      source={source}
      className="w-[80px] h-[80px] rounded-xl bg-gray-100"
      resizeMode="cover"
      onError={() => setFailed(true)}
    />
  );
};

export default function CartTab() {
  const router = useRouter();
  const {
    cart,
    removeFromCart,
    incrementQuantity,
    decrementQuantity,
    getCartItemCount,
    getCartTotal,
    getLiveCartItemPrice,
    isLoading,
    lastPlacedOrder,
    dismissPlacedOrder,
    reorderFromOrder,
  } = useCart();
  const { showError, showInfo } = useToast();

  const menuItems = cart.filter((item) => item.type === "menu" || !item.type);
  const sideItems = cart.filter((item) => item.type === "side");

  const handleRemoveItem = (item) => {
    Alert.alert("Remove Item", `Remove ${item.name} from cart?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => removeFromCart(item.id, item.type),
      },
    ]);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      showError("Add items to cart first");
      return;
    }

    const isGuest = (await AsyncStorage.getItem("isGuest")) === "true";
    const userId = await AsyncStorage.getItem("userId");
    const signedIn =
      !!auth.currentUser || (userId && userId !== "guest" && !isGuest);

    if (!signedIn || isGuest) {
      showInfo(
        "Please sign up or sign in first so you can place your order."
      );
      router.push("/(auth)/signin");
      return;
    }

    router.push("/checkout");
  };

  const handleQuantityChange = (item, action) => {
    if (action === "increment") {
      incrementQuantity(item.id, item.type);
      showInfo(`${item.name}: ${item.quantity + 1}`);
    } else {
      decrementQuantity(item.id, item.type);
    }
  };

  const renderCartItem = (item) => {
    const unitPrice = getLiveCartItemPrice(item);
    const lineTotal = unitPrice * (item.quantity || 1);

    return (
      <View
        key={`${item.id}_${item.type || "menu"}`}
        className="bg-white rounded-2xl p-4 mb-3 flex-row items-center border border-gray-100"
        style={{
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.06,
          shadowRadius: 6,
          elevation: 2,
        }}
      >
        <CartItemImage item={item} />

        <View className="flex-1 ml-3 justify-center">
          <Text className="text-black font-bold text-base" numberOfLines={2}>
            {item.name}
          </Text>
          {item.category ? (
            <Text className="text-gray-400 text-xs mt-0.5">{item.category}</Text>
          ) : null}
          <Text className="text-[#CF2526] font-semibold text-sm mt-1">
            Rs. {unitPrice.toFixed(0)} each
          </Text>
          <Text className="text-gray-600 text-xs mt-0.5">
            Line total: Rs. {lineTotal.toFixed(0)}
          </Text>
        </View>

        <View className="items-end justify-between ml-2">
          <TouchableOpacity onPress={() => handleRemoveItem(item)} className="p-1">
            <Ionicons name="trash-outline" size={22} color="#9CA3AF" />
          </TouchableOpacity>
          <View className="flex-row items-center mt-3 bg-gray-50 rounded-full px-1">
            <TouchableOpacity
              onPress={() => handleQuantityChange(item, "decrement")}
              className="p-2"
            >
              <Ionicons name="remove" size={18} color="#000" />
            </TouchableOpacity>
            <Text className="text-black px-2 font-bold text-sm min-w-[24px] text-center">
              {item.quantity}
            </Text>
            <TouchableOpacity
              onPress={() => handleQuantityChange(item, "increment")}
              className="p-2"
            >
              <Ionicons name="add" size={18} color="#000" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const renderPlacedOrder = () => {
    if (!lastPlacedOrder?.items?.length) return null;
    const items = lastPlacedOrder.items;

    return (
      <View className="mb-6">
        <View className="bg-[#E8F5E9] rounded-2xl p-4 mb-4 flex-row items-center">
          <View className="bg-[#22C55E] w-10 h-10 rounded-full items-center justify-center">
            <Ionicons name="checkmark" size={24} color="#fff" />
          </View>
          <View className="flex-1 ml-3">
            <Text className="text-[#166534] font-bold text-base">Order placed!</Text>
            <Text className="text-[#166534] text-xs mt-0.5">
              {lastPlacedOrder.orderNumber} · {formatDateTime(lastPlacedOrder.createdAt)}
            </Text>
          </View>
        </View>

        <Text className="text-gray-700 font-bold text-sm mb-3 uppercase tracking-wide">
          Your order
        </Text>

        {items.map((item, idx) => (
          <View
            key={`placed_${item.id}_${idx}`}
            className="bg-white rounded-2xl p-4 mb-3 flex-row items-center border border-gray-100"
          >
            <Image
              source={getOrderItemImage(item)}
              className="w-[80px] h-[80px] rounded-xl"
              resizeMode="cover"
            />
            <View className="flex-1 ml-3">
              <Text className="text-black font-bold text-base" numberOfLines={2}>
                {item.name}
              </Text>
              <Text className="text-gray-500 text-xs mt-1">
                Qty {item.quantity || 1} × Rs. {Number(item.price || 0).toFixed(0)}
              </Text>
            </View>
            <Text className="text-[#CF2526] font-bold">
              Rs. {((item.price || 0) * (item.quantity || 1)).toFixed(0)}
            </Text>
          </View>
        ))}

        <View className="bg-white rounded-2xl p-4 mb-3 border border-gray-100">
          <View className="flex-row justify-between">
            <Text className="text-gray-600">Total paid</Text>
            <Text className="text-[#CF2526] font-bold text-lg">
              Rs. {Number(lastPlacedOrder.totalAmount || 0).toFixed(0)}
            </Text>
          </View>
          <Text className="text-gray-500 text-xs mt-2" numberOfLines={2}>
            Delivered to: {lastPlacedOrder.address || "—"}
          </Text>
        </View>

        <View className="flex-row gap-3">
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/settings/DeliveryTracker",
                params: { orderId: lastPlacedOrder.id },
              })
            }
            className="flex-1 bg-[#CF2526] py-3 rounded-xl items-center"
          >
            <Text className="text-white font-bold">Track order</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={async () => {
              const ok = await reorderFromOrder(lastPlacedOrder, { mode: "replace" });
              if (ok) {
                await dismissPlacedOrder();
              }
            }}
            className="flex-1 bg-gray-100 py-3 rounded-xl items-center"
          >
            <Text className="text-gray-800 font-bold">Order again</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push("/(tabs)/delivery");
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8F8F8] items-center justify-center">
        <Text className="text-gray-600">Loading cart...</Text>
      </SafeAreaView>
    );
  }

  const showPlacedOnly = cart.length === 0 && lastPlacedOrder?.items?.length > 0;

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]">
      <ScreenHeader
        title={showPlacedOnly ? "Your Order" : "Your Cart"}
        subtitle={
          !showPlacedOnly
            ? `${getCartItemCount()} ${getCartItemCount() === 1 ? "item" : "items"}${
                cart.length > 0 ? ` · Rs. ${getCartTotal().toFixed(0)}` : ""
              }`
            : undefined
        }
        onBack={handleBack}
      />

      <ScrollView className="flex-1 px-4 pt-4" showsVerticalScrollIndicator={false}>
        {showPlacedOnly ? (
          renderPlacedOrder()
        ) : cart.length === 0 ? (
          <>
            {lastPlacedOrder?.items?.length > 0 && renderPlacedOrder()}
            {!lastPlacedOrder?.items?.length && (
              <View className="items-center mt-16 px-6">
                <View className="bg-white p-6 rounded-full mb-4">
                  <Ionicons name="cart-outline" size={64} color="#CF2526" />
                </View>
                <Text className="text-black text-center text-lg font-bold">
                  Your cart is empty
                </Text>
                <Text className="text-gray-400 text-center mt-2 mb-8">
                  Browse the menu and add dishes — they will appear here with photos
                </Text>
                <TouchableOpacity
                  onPress={() => router.push("/(tabs)/home")}
                  className="bg-[#CF2526] px-8 py-3 rounded-full"
                >
                  <Text className="text-white font-bold">Browse Menu</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => router.push("/settings/Myorders")}
                  className="mt-4 px-6 py-3 rounded-full border border-[#CF2526]"
                >
                  <Text className="text-[#CF2526] font-bold">View order history</Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        ) : (
          <>
            {menuItems.length > 0 && (
              <View className="mb-2">
                <Text className="text-gray-700 font-bold text-sm mb-3 uppercase tracking-wide">
                  Menu items
                </Text>
                {menuItems.map(renderCartItem)}
              </View>
            )}
            {sideItems.length > 0 && (
              <View className="mb-4">
                <Text className="text-gray-700 font-bold text-sm mb-3 uppercase tracking-wide">
                  Add-ons
                </Text>
                {sideItems.map(renderCartItem)}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {cart.length > 0 && (
        <View className="p-4 bg-white border-t border-gray-100">
          <View className="flex-row justify-between mb-3 px-1">
            <Text className="text-gray-600 font-medium">Subtotal</Text>
            <Text className="text-black font-bold">Rs. {getCartTotal().toFixed(0)}</Text>
          </View>
          <TouchableOpacity
            onPress={handleCheckout}
            className="bg-[#CF2526] py-4 rounded-2xl items-center"
          >
            <Text className="text-white font-bold text-lg">Proceed to Checkout</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}
