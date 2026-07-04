// import React from "react";
// import {
//   View,
//   Text,
//   ScrollView,
//   TouchableOpacity,
//   Image,
//   ActivityIndicator,
// } from "react-native";
// import { SafeAreaView } from "react-native-safe-area-context";
// import { useRouter } from "expo-router";
// import Ionicons from "@expo/vector-icons/Ionicons";
// import { useCart } from "../../store/cartContext";
// import { useLocation } from "../../store/locationContext";
// import { getImage } from "../../utils/imageMap";
// import { Fonts } from "../../constants/Typography";
// import DeliveryLocationModal from "../../components/DeliveryLocationModal";

// const logo = require("../../assets/images/logo.png");

// export default function CartTab() {
//   const router = useRouter();
//   const { cart, incrementQuantity, decrementQuantity, removeFromCart, getCartTotal, isLoading } =
//     useCart();
//   const { headerLabel, headerAddress } = useLocation();
//   const [locationOpen, setLocationOpen] = React.useState(false);

//   const subtotal = getCartTotal();
//   const deliveryFee = subtotal >= 1500 ? 0 : 150;
//   const total = subtotal + deliveryFee;

//   const imgSrc = (item) => {
//     const r = getImage(item.imageUrl || item.imageAsset || item.image);
//     return r || logo;
//   };

//   if (isLoading) {
//     return (
//       <SafeAreaView className="flex-1 items-center justify-center bg-[#F5F5F5]">
//         <ActivityIndicator color="#CF2526" size="large" />
//       </SafeAreaView>
//     );
//   }

//   return (
//     <SafeAreaView className="flex-1 bg-[#F5F5F5]" edges={["top"]}>
//       <View className="px-4 py-3 bg-white border-b border-gray-100">
//         <Text style={{ fontFamily: Fonts.Poppins.Medium, fontSize: 22 }}>Cart</Text>
//         <TouchableOpacity
//           onPress={() => setLocationOpen(true)}
//           className="flex-row items-center mt-2 bg-[#FFF5F5] rounded-xl px-3 py-2"
//         >
//           <Ionicons name="location" size={18} color="#CF2526" />
//           <View className="ml-2 flex-1">
//             <Text style={{ fontSize: 12, fontWeight: "700", color: "#CF2526" }}>{headerLabel}</Text>
//             <Text style={{ fontSize: 11, color: "#666" }} numberOfLines={1}>
//               {headerAddress}
//             </Text>
//           </View>
//           <Text style={{ color: "#CF2526", fontSize: 12, fontWeight: "600" }}>Change</Text>
//         </TouchableOpacity>
//       </View>

//       <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
//         {cart.length === 0 ? (
//           <View className="items-center mt-16">
//             <Ionicons name="cart-outline" size={72} color="#CBD5E0" />
//             <Text style={{ fontFamily: Fonts.Poppins.Medium, marginTop: 12, fontSize: 16 }}>
//               Your cart is empty
//             </Text>
//             <TouchableOpacity
//               onPress={() => router.push("/home")}
//               className="mt-6 bg-[#CF2526] px-8 py-3 rounded-full"
//             >
//               <Text style={{ color: "#fff", fontWeight: "700" }}>Browse menu</Text>
//             </TouchableOpacity>
//           </View>
//         ) : (
//           cart.map((item) => (
//             <View
//               key={`${item.id}-${item.type || "menu"}`}
//               className="bg-white rounded-xl p-3 mb-3 flex-row border border-gray-100"
//             >
//               <Image source={imgSrc(item)} className="w-20 h-20 rounded-lg" resizeMode="cover" />
//               <View className="flex-1 ml-3 justify-between">
//                 <Text style={{ fontFamily: Fonts.Poppins.Medium, fontSize: 14 }} numberOfLines={2}>
//                   {item.name}
//                 </Text>
//                 <Text style={{ color: "#CF2526", fontWeight: "700" }}>Rs {item.price}</Text>
//                 <View className="flex-row items-center justify-between mt-1">
//                   <View className="flex-row items-center">
//                     <TouchableOpacity onPress={() => decrementQuantity(item.id, item.type)}>
//                       <Ionicons name="remove-circle-outline" size={26} color="#CF2526" />
//                     </TouchableOpacity>
//                     <Text className="mx-3 font-bold">{item.quantity}</Text>
//                     <TouchableOpacity onPress={() => incrementQuantity(item.id, item.type)}>
//                       <Ionicons name="add-circle" size={26} color="#CF2526" />
//                     </TouchableOpacity>
//                   </View>
//                   <TouchableOpacity onPress={() => removeFromCart(item.id, item.type)}>
//                     <Ionicons name="trash-outline" size={22} color="#999" />
//                   </TouchableOpacity>
//                 </View>
//               </View>
//             </View>
//           ))
//         )}
//       </ScrollView>

//       {cart.length > 0 ? (
//         <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-4">
//           <View className="flex-row justify-between mb-1">
//             <Text style={{ color: "#666" }}>Subtotal</Text>
//             <Text style={{ fontWeight: "700" }}>Rs {subtotal.toFixed(0)}</Text>
//           </View>
//           <View className="flex-row justify-between mb-3">
//             <Text style={{ color: "#666" }}>Delivery</Text>
//             <Text style={{ fontWeight: "700" }}>Rs {deliveryFee}</Text>
//           </View>
//           <TouchableOpacity
//             onPress={() => router.push("/checkout")}
//             className="bg-[#CF2526] py-4 rounded-2xl items-center"
//           >
//             <Text style={{ color: "#fff", fontFamily: Fonts.Poppins.Medium, fontSize: 15 }}>
//               Checkout · Rs {total.toFixed(0)}
//             </Text>
//           </TouchableOpacity>
//         </View>
//       ) : null}

//       <DeliveryLocationModal visible={locationOpen} onClose={() => setLocationOpen(false)} />
//     </SafeAreaView>
//   );
// }
