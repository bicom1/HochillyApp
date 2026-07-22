// import {
//   View,
//   Text,
//   Modal,
//   TouchableOpacity,
//   ScrollView,
//   Image,
//   Alert,
// } from "react-native";
// import React from "react";
// import Ionicons from "@expo/vector-icons/Ionicons";
// import { useCart } from "../../store/cartContext";
// import { useRouter } from "expo-router";

// const CartComponent = ({ visible, onClose }) => {
//   const {
//     cart,
//     restaurantId,
//     removeFromCart,
//     updateQuantity,
//     clearCart,
//     getCartTotal,
//     getCartItemCount,
//   } = useCart();
//   const router = useRouter();

//   const handleCheckout = () => {
//     if (cart.length === 0) {
//       Alert.alert("Cart Empty", "Please add items to cart first");
//       return;
//     }
//     onClose();
//     router.push("/checkout");
//   };

//   const handleRemoveItem = (itemId, itemName) => {
//     Alert.alert("Remove Item", `Remove ${itemName} from cart?`, [
//       { text: "Cancel", style: "cancel" },
//       {
//         text: "Remove",
//         style: "destructive",
//         onPress: () => removeFromCart(itemId),
//       },
//     ]);
//   };

//   return (
//     <Modal
//       visible={visible}
//       animationType="slide"
//       transparent={true}
//       onRequestClose={onClose}
//     >
//       <View className="flex-1 bg-[#00000080] justify-end">
//         <View className="bg-[#2b2b2b] rounded-t-3xl max-h-[85%]">
//           {/* Header */}
//           <View className="flex-row justify-between items-center p-4 border-b border-[#474747]">
//             <View className="flex-row items-center">
//               <View className="bg-[#f49b33] p-2 rounded-full mr-3">
//                 <Ionicons name="cart" size={24} color="#fff" />
//               </View>
//               <View>
//                 <Text className="text-white text-xl font-bold">Your Cart</Text>
//                 <Text className="text-white/70 text-sm">
//                   {getCartItemCount()} {getCartItemCount() === 1 ? "item" : "items"}
//                 </Text>
//               </View>
//             </View>
//             <TouchableOpacity onPress={onClose}>
//               <Ionicons name="close-circle" size={32} color="#f49b33" />
//             </TouchableOpacity>
//           </View>

//           {/* Cart Items */}
//           <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
//             {cart.length === 0 ? (
//               <View className="py-16 items-center px-4">
//                 <Ionicons name="cart-outline" size={80} color="#474747" />
//                 <Text className="text-white text-xl font-bold mt-4">
//                   Your cart is empty
//                 </Text>
//                 <Text className="text-white/70 text-center mt-2">
//                   Add items from the menu to get started
//                 </Text>
//               </View>
//             ) : (
//               <View className="p-4">
//                 {cart.map((item) => (
//                   <View
//                     key={item.id}
//                     className="bg-[#474747] rounded-xl p-4 mb-3 flex-row"
//                   >
//                     <Image
//                       source={{
//                         uri: item.image || "https://via.placeholder.com/100",
//                       }}
//                       className="w-20 h-20 rounded-lg mr-3"
//                       resizeMode="cover"
//                     />
//                     <View className="flex-1">
//                       <View className="flex-row justify-between items-start mb-2">
//                         <View className="flex-1 mr-2">
//                           <Text className="text-white text-base font-bold mb-1">
//                             {item.name}
//                           </Text>
//                           <Text className="text-[#f49b33] font-bold">
//                             ${item.price?.toFixed(2)}
//                           </Text>
//                         </View>
//                         <TouchableOpacity
//                           onPress={() => handleRemoveItem(item.id, item.name)}
//                         >
//                           <Ionicons
//                             name="trash-outline"
//                             size={20}
//                             color="#ff4444"
//                           />
//                         </TouchableOpacity>
//                       </View>

//                       {/* Quantity Controls */}
//                       <View className="flex-row items-center justify-between mt-2">
//                         <View className="flex-row items-center bg-[#2b2b2b] rounded-lg">
//                           <TouchableOpacity
//                             onPress={() =>
//                               updateQuantity(item.id, item.quantity - 1)
//                             }
//                             className="px-3 py-2"
//                           >
//                             <Ionicons name="remove" size={20} color="#fff" />
//                           </TouchableOpacity>
//                           <Text className="text-white font-bold px-4 py-2">
//                             {item.quantity}
//                           </Text>
//                           <TouchableOpacity
//                             onPress={() =>
//                               updateQuantity(item.id, item.quantity + 1)
//                             }
//                             className="px-3 py-2"
//                           >
//                             <Ionicons name="add" size={20} color="#fff" />
//                           </TouchableOpacity>
//                         </View>
//                         <Text className="text-white font-bold">
//                           ${(item.price * item.quantity).toFixed(2)}
//                         </Text>
//                       </View>
//                     </View>
//                   </View>
//                 ))}
//               </View>
//             )}
//           </ScrollView>

//           {/* Footer */}
//           {cart.length > 0 && (
//             <View className="border-t border-[#474747] p-4 bg-[#2b2b2b]">
//               <View className="flex-row justify-between items-center mb-4">
//                 <Text className="text-white text-lg font-bold">Total:</Text>
//                 <Text className="text-[#f49b33] text-2xl font-bold">
//                   ${getCartTotal().toFixed(2)}
//                 </Text>
//               </View>
//               <TouchableOpacity
//                 onPress={handleCheckout}
//                 className="bg-[#f49b33] py-4 rounded-xl flex-row items-center justify-center"
//               >
//                 <Text className="text-white text-lg font-bold mr-2">
//                   Proceed to Checkout
//                 </Text>
//                 <Ionicons name="arrow-forward" size={20} color="#fff" />
//               </TouchableOpacity>
//             </View>
//           )}
//         </View>
//       </View>
//     </Modal>
//   );
// };

// export default CartComponent;

import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
} from "react-native";
import React, { useState, useEffect } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useCart } from "../../store/cartContext";
import { useRouter } from "expo-router";
import { useToast } from "../../store/toastContext";
import { getCartItemImage } from "../../utils/cartHelpers";
import { useLocation } from "../../store/locationContext";
import ScreenHeader from "../common/ScreenHeader";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { auth } from "../../config/firebaseConfig";

const CartComponent = ({ visible, onClose }) => {
  const {
    cart,
    removeFromCart,
    incrementQuantity,
    decrementQuantity,
    getCartItemCount,
    lastPlacedOrder,
  } = useCart();

  const router = useRouter();
  const { showError, showInfo } = useToast();
  const { getDisplayInfo, openLocationModal } = useLocation();

  const [selectedIds, setSelectedIds] = useState([]);
  const [selectAll, setSelectAll] = useState(false);

  const menuItems = cart.filter((item) => item.type === "menu" || !item.type);
  const sideItems = cart.filter((item) => item.type === "side");

  // Select/Deselect all
  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedIds([]);
    } else {
      setSelectedIds(cart.map(itemKey));
    }
    setSelectAll(!selectAll);
  };

  const itemKey = (item) => `${item.id}_${item.type || "menu"}`;

  const toggleItem = (item) => {
    const key = itemKey(item);
    if (selectedIds.includes(key)) {
      setSelectedIds(selectedIds.filter((i) => i !== key));
    } else {
      setSelectedIds([...selectedIds, key]);
    }
  };

  useEffect(() => {
    setSelectAll(selectedIds.length === cart.length && cart.length > 0);
  }, [selectedIds, cart]);

  const handleRemoveItem = (item) => {
    Alert.alert(
      "Remove Item",
      `Remove ${item.name} from cart?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => removeFromCart(item.id, item.type),
        },
      ]
    );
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
      onClose();
      router.push("/(auth)/signin");
      return;
    }

    onClose();
    router.push("/checkout");
  };

  const handleQuantityChange = (item, action) => {
    if (action === "increment") {
      incrementQuantity(item.id, item.type);
      showInfo(`Quantity updated: ${item.quantity + 1}`);
    } else {
      decrementQuantity(item.id, item.type);
      if (item.quantity > 1) {
        showInfo(`Quantity updated: ${item.quantity - 1}`);
      }
    }
  };

  const renderItem = (item) => (
    <View
      key={itemKey(item)}
      className="bg-white shadow-md rounded-xl p-4 mb-3 flex-row items-center"
    >
      {/* Checkbox */}
      <TouchableOpacity onPress={() => toggleItem(item)}>
        <Ionicons
          name={selectedIds.includes(itemKey(item)) ? "checkbox-outline" : "square-outline"}
          size={20}
          color="#CF2526"
        />
      </TouchableOpacity>

      {/* Image */}
      <Image
        source={getCartItemImage(item)}
        className="w-20 h-20 rounded-lg mx-3"
        resizeMode="cover"
      />

      {/* Name & Price */}
      <View className="flex-1 justify-between">
        <Text className="text-black font-bold text-base" numberOfLines={1}>
          {item.name}
        </Text>
        <View className="bg-[#D421291A] rounded-full px-2 py-[1px] self-start mt-1">
          <Text className="text-[14px] font-semibold text-[#D42129]">
            Rs. {item.price.toFixed(2)}
          </Text>
        </View>
      </View>

      {/* Delete + Quantity */}
      <View className="justify-start items-end ml-2">
        <TouchableOpacity onPress={() => handleRemoveItem(item)}>
          <Ionicons name="trash-outline" size={24} color="black" />
        </TouchableOpacity>

        <View className="flex-row items-center mt-3">
          <TouchableOpacity
            onPress={() => handleQuantityChange(item, "decrement")}
            className="bg-white p-2 rounded-full shadow-md"
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.2,
              shadowRadius: 2,
              elevation: 3,
            }}
          >
            <Ionicons name="remove" size={16} color="#000" />
          </TouchableOpacity>

          <Text className="text-black px-3 font-bold text-sm">{item.quantity}</Text>

          <TouchableOpacity
            onPress={() => handleQuantityChange(item, "increment")}
            className="bg-white p-2 rounded-full shadow-md"
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.2,
              shadowRadius: 2,
              elevation: 3,
            }}
          >
            <Ionicons name="add" size={16} color="#000" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={{ flex: 1, backgroundColor: "#00000080", justifyContent: "flex-end" }}>
        <View className="bg-white rounded-t-3xl max-h-[85%]">
          <ScreenHeader
            title={`Cart (${getCartItemCount()})`}
            onBack={onClose}
            rightElement={
              <TouchableOpacity
                onPress={onClose}
                className="w-10 h-10 bg-white rounded-full items-center justify-center shadow-md"
              >
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            }
          />

          <ScrollView className="p-4" showsVerticalScrollIndicator={false}>
            {/* Delivery / Pickup summary (end-to-end feel) */}
            <TouchableOpacity
              onPress={() => openLocationModal?.()}
              activeOpacity={0.85}
              className="bg-[#F8F8F8] border border-gray-200 rounded-2xl p-4 mb-4"
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 pr-2">
                  <Ionicons
                    name={getDisplayInfo()?.title === "Take Away" ? "storefront-outline" : "location-outline"}
                    size={18}
                    color="#CF2526"
                  />
                  <Text className="text-black font-bold ml-2">
                    {getDisplayInfo()?.title || "Delivery"}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
              </View>
              <Text className="text-gray-500 text-xs mt-2" numberOfLines={2}>
                {getDisplayInfo()?.subtitle || "Tap to set delivery address"}
              </Text>
            </TouchableOpacity>

            {cart.length === 0 ? (
              <View className="items-center mt-10">
                <Ionicons name="cart-outline" size={80} color="#666" />
                <Text className="text-black text-center mt-4 text-lg">Cart is empty</Text>
                <Text className="text-gray-400 text-center mt-2">Add items to get started</Text>
                {lastPlacedOrder?.id ? (
                  <TouchableOpacity
                    onPress={() => {
                      onClose?.();
                      router.push({
                        pathname: "/settings/Myorders",
                      });
                    }}
                    className="mt-6 bg-white border border-gray-200 px-6 py-3 rounded-full"
                    activeOpacity={0.88}
                  >
                    <Text className="text-black font-bold">View previous orders</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : (
              <>
                {/* Menu Items with Select All */}
                {menuItems.length > 0 && (
                  <View className="mb-4">
                    <View className="flex-row justify-between items-center mb-2">
                      <Text className="text-black font-bold text-lg">Menu Items</Text>
                      <TouchableOpacity onPress={toggleSelectAll} className="flex-row items-center">
                        <Ionicons
                          name={selectAll ? "checkbox-outline" : "square-outline"}
                          size={20}
                          color="#CF2526"
                        />
                        <Text className="ml-2 text-black font-semibold">Select All</Text>
                      </TouchableOpacity>
                    </View>
                    {menuItems.map(renderItem)}
                  </View>
                )}

                {/* Side Items */}
                {sideItems.length > 0 && sideItems.map(renderItem)}
              </>
            )}
          </ScrollView>

          {/* Footer */}
          {cart.length > 0 && (
            <View className="p-4 bg-white border-t border-dashed border-gray-300">
              <TouchableOpacity
                onPress={handleCheckout}
                className="bg-[#CF2526] py-4 px-6 rounded-full items-center self-center w-[50%]"
              >
                <Text className="text-white font-bold text-lg">Checkout</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

export default CartComponent;


