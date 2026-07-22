// import {
//   View,
//   Text,
//   ScrollView,
//   TouchableOpacity,
//   TextInput,
//   SafeAreaView,
//   Image,
//   Dimensions,
//   ActivityIndicator,
//   Alert,
//   Platform,
//   StatusBar,
// } from "react-native";
// import React, { useState } from "react";
// import { useRouter } from "expo-router";
// import Ionicons from "@expo/vector-icons/Ionicons";

// const { width } = Dimensions.get("window");

// const cardImg = require("../../assets/images/card.png");

// const PaymentMethods = () => {
//   const router = useRouter();
//   const [loading, setLoading] = useState(false);

//   const [cardData, setCardData] = useState({
//     cardNumber: "",
//     cardName: "",
//     cardId: "",
//     expiry: "",
//     cvv: "",
//   });

//   const handleSave = () => {
//     if (
//       !cardData.cardNumber ||
//       !cardData.cardName ||
//       !cardData.cardId ||
//       !cardData.expiry ||
//       !cardData.cvv
//     ) {
//       Alert.alert("Error", "Please fill all card details");
//       return;
//     }

//     setLoading(true);
//     setTimeout(() => {
//       setLoading(false);
//       Alert.alert("Success", "Payment method saved!");
//       router.back();
//     }, 1200);
//   };

//   return (
//     <View className="flex-1 bg-white">
//       <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
//       {/* Safe area for top */}
//       <SafeAreaView className="bg-white">
//         {/* Header */}
//         <View 
//           className="px-4 flex-row items-center justify-center relative border-b border-dashed border-gray-300 "
//           style={{
//             paddingTop: Platform.OS === 'android' ? 16 : 8,
//             paddingBottom: 16,
//             marginTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0,
//           }}
//         >
//           <TouchableOpacity
//             onPress={() => router.back()}
//             className="absolute left-4"
//             style={{ 
//               zIndex: 10,
//               top: Platform.OS === 'android' ? 16 : 8,
//             }}
//           >
//             <Ionicons name="chevron-back" size={24} color="#666" className="bg-white shadow-md rounded-full"/>
//           </TouchableOpacity>

//           <Text className="text-gray-900 text-xl font-bold ">
//             Payment Methods
//           </Text>
//         </View>
//       </SafeAreaView>

//       <ScrollView 
//         showsVerticalScrollIndicator={false}
//         className="flex-1"
//       >
//         <View className="px-5 py-4">
//           {/* CARD IMAGE */}
//           <View className="items-center mb-6">
//             <Image
//               source={cardImg}
//               style={{
//                 width: width * 0.9,
//                 height: width * 0.55,
//                 borderRadius: 18,
//               }}
//               resizeMode="contain"
//             />
//           </View>

//           {/* CARD NUMBER */}
//           <View className="mb-4">
//             <Text className="text-gray-900 font-semibold mb-2 text-base">
//               Card Number
//             </Text>
//             <TextInput
//               className="bg-white border border-[#D0D5DD] text-gray-900 p-4 rounded-lg text-base"
//               placeholder="1234 5678 9012 3456"
//               placeholderTextColor="#9CA3AF"
//               keyboardType="number-pad"
//               maxLength={16}
//               value={cardData.cardNumber}
//               onChangeText={(text) =>
//                 setCardData({ ...cardData, cardNumber: text })
//               }
//             />
//           </View>

//           {/* CARD HOLDER NAME */}
//           <View className="mb-4">
//             <Text className="text-gray-900 font-semibold mb-2 text-base">
//               Card Holder Name
//             </Text>
//             <TextInput
//               className="bg-white border border-[#D0D5DD] text-gray-900 p-4 rounded-lg text-base"
//               placeholder="Enter name on card"
//               placeholderTextColor="#9CA3AF"
//               value={cardData.cardName}
//               onChangeText={(text) =>
//                 setCardData({ ...cardData, cardName: text })
//               }
//             />
//           </View>

//           {/* CARD ID */}
//           <View className="mb-4">
//             <Text className="text-gray-900 font-semibold mb-2 text-base">
//               Card ID
//             </Text>
//             <TextInput
//               className="bg-white border border-[#D0D5DD] text-gray-900 p-4 rounded-lg text-base"
//               placeholder="Enter card ID"
//               placeholderTextColor="#9CA3AF"
//               keyboardType="number-pad"
//               value={cardData.cardId}
//               onChangeText={(text) =>
//                 setCardData({ ...cardData, cardId: text })
//               }
//             />
//           </View>

//           {/* EXPIRY DATE */}
//           <View className="mb-4">
//             <Text className="text-gray-900 font-semibold mb-2 text-base">
//               Expiry Date
//             </Text>
//             <TextInput
//               className="bg-white border border-[#D0D5DD] text-gray-900 p-4 rounded-lg text-base"
//               placeholder="MM/YY"
//               placeholderTextColor="#9CA3AF"
//               keyboardType="number-pad"
//               maxLength={5}
//               value={cardData.expiry}
//               onChangeText={(text) =>
//                 setCardData({ ...cardData, expiry: text })
//               }
//             />
//           </View>

//           {/* CVV */}
//           <View className="mb-6">
//             <Text className="text-gray-900 font-semibold mb-2 text-base">
//               CVV
//             </Text>
//             <TextInput
//               className="bg-white border border-[#D0D5DD] text-gray-900 p-4 rounded-lg text-base"
//               placeholder="123"
//               placeholderTextColor="#9CA3AF"
//               keyboardType="number-pad"
//               secureTextEntry
//               maxLength={3}
//               value={cardData.cvv}
//               onChangeText={(text) =>
//                 setCardData({ ...cardData, cvv: text })
//               }
//             />
//           </View>

//           {/* SAVE BUTTON */}
//           <TouchableOpacity
//             onPress={handleSave}
//             disabled={loading}
//             className="bg-[#CF2526] py-4 rounded-xl flex-row items-center justify-center mb-8"
//           >
//             {loading ? (
//               <ActivityIndicator color="#fff" />
//             ) : (
//               <>
//                 <Ionicons name="card-outline" size={22} color="#fff" />
//                 <Text className="text-white text-lg font-bold ml-2">
//                   Save Card
//                 </Text>
//               </>
//             )}
//           </TouchableOpacity>
//         </View>
//       </ScrollView>
//     </View>
//   );
// };

// export default PaymentMethods;
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
  StatusBar,
  KeyboardAvoidingView,
  useWindowDimensions,
} from "react-native";
import React, { useState } from "react";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import ScreenHeader from "../../components/common/ScreenHeader";

const cardImg = require("../../assets/images/card.png");

// ---- Formatting helpers ----
const formatCardNumber = (text) => {
  const digits = text.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
};

const formatExpiry = (text) => {
  const digits = text.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
};

const isExpiryValid = (expiry) => {
  const match = expiry.match(/^(\d{2})\/(\d{2})$/);
  if (!match) return false;
  const month = parseInt(match[1], 10);
  return month >= 1 && month <= 12;
};

const PaymentMethods = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [loading, setLoading] = useState(false);
  const [cardData, setCardData] = useState({
    cardNumber: "",
    cardName: "",
    cardId: "",
    expiry: "",
    cvv: "",
  });

  // Responsive but clamped so it never gets absurdly big/small
  const isSmallDevice = width < 360;
  const isLargeDevice = width >= 768; // tablets / large screens

  const horizontalPadding = isLargeDevice ? 40 : 20;
  const contentMaxWidth = isLargeDevice ? 560 : undefined;

  const imageWidth = isLargeDevice ? 480 : width - horizontalPadding * 2;
  const imageHeight = Math.min(imageWidth * 0.56, height * 0.28);

  const baseFont = isSmallDevice ? 14 : 16;
  const labelFont = isSmallDevice ? 14 : 16;

  const updateField = (field, value) => {
    setCardData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    const digitsOnly = cardData.cardNumber.replace(/\D/g, "");

    if (
      !digitsOnly ||
      !cardData.cardName.trim() ||
      !cardData.cardId.trim() ||
      !cardData.expiry ||
      !cardData.cvv
    ) {
      Alert.alert("Error", "Please fill all card details");
      return;
    }

    if (digitsOnly.length < 13 || digitsOnly.length > 16) {
      Alert.alert("Error", "Please enter a valid card number");
      return;
    }

    if (!isExpiryValid(cardData.expiry)) {
      Alert.alert("Error", "Please enter a valid expiry date (MM/YY)");
      return;
    }

    if (cardData.cvv.length < 3) {
      Alert.alert("Error", "Please enter a valid CVV");
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      Alert.alert("Success", "Payment method saved!");
      router.back();
    }, 1200);
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      <SafeAreaView style={{ flex: 1, backgroundColor: "#ffffff" }} edges={["top", "left", "right"]}>
        <ScreenHeader title="Payment Methods" />

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: horizontalPadding,
              paddingTop: 16,
              paddingBottom: Math.max(insets.bottom, 24) + 24,
              alignItems: isLargeDevice ? "center" : "stretch",
            }}
          >
            <View style={{ width: "100%", maxWidth: contentMaxWidth }}>
              {/* CARD IMAGE */}
              <View style={{ alignItems: "center", marginBottom: 24 }}>
                <Image
                  source={cardImg}
                  style={{
                    width: imageWidth,
                    height: imageHeight,
                    borderRadius: 18,
                  }}
                  resizeMode="contain"
                />
              </View>

              {/* CARD NUMBER */}
              <View style={{ marginBottom: 16 }}>
                <Text
                  style={{ fontSize: labelFont, fontWeight: "600", color: "#111827", marginBottom: 8 }}
                >
                  Card Number
                </Text>
                <TextInput
                  style={{
                    borderWidth: 1,
                    borderColor: "#D0D5DD",
                    color: "#111827",
                    padding: 16,
                    borderRadius: 8,
                    fontSize: baseFont,
                  }}
                  placeholder="1234 5678 9012 3456"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="number-pad"
                  maxLength={19} // 16 digits + 3 spaces
                  value={cardData.cardNumber}
                  onChangeText={(text) => updateField("cardNumber", formatCardNumber(text))}
                  returnKeyType="next"
                />
              </View>

              {/* CARD HOLDER NAME */}
              <View style={{ marginBottom: 16 }}>
                <Text
                  style={{ fontSize: labelFont, fontWeight: "600", color: "#111827", marginBottom: 8 }}
                >
                  Card Holder Name
                </Text>
                <TextInput
                  style={{
                    borderWidth: 1,
                    borderColor: "#D0D5DD",
                    color: "#111827",
                    padding: 16,
                    borderRadius: 8,
                    fontSize: baseFont,
                  }}
                  placeholder="Enter name on card"
                  placeholderTextColor="#9CA3AF"
                  autoCapitalize="words"
                  value={cardData.cardName}
                  onChangeText={(text) => updateField("cardName", text)}
                  returnKeyType="next"
                />
              </View>

              {/* CARD ID */}
              <View style={{ marginBottom: 16 }}>
                <Text
                  style={{ fontSize: labelFont, fontWeight: "600", color: "#111827", marginBottom: 8 }}
                >
                  Card ID
                </Text>
                <TextInput
                  style={{
                    borderWidth: 1,
                    borderColor: "#D0D5DD",
                    color: "#111827",
                    padding: 16,
                    borderRadius: 8,
                    fontSize: baseFont,
                  }}
                  placeholder="Enter card ID"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="number-pad"
                  value={cardData.cardId}
                  onChangeText={(text) => updateField("cardId", text.replace(/\D/g, ""))}
                  returnKeyType="next"
                />
              </View>

              {/* EXPIRY + CVV side by side on wider screens, stacked on small ones */}
              <View
                style={{
                  flexDirection: isSmallDevice ? "column" : "row",
                  marginBottom: 8,
                }}
              >
                <View
                  style={{
                    flex: 1,
                    marginBottom: 16,
                    marginRight: isSmallDevice ? 0 : 12,
                  }}
                >
                  <Text
                    style={{ fontSize: labelFont, fontWeight: "600", color: "#111827", marginBottom: 8 }}
                  >
                    Expiry Date
                  </Text>
                  <TextInput
                    style={{
                      borderWidth: 1,
                      borderColor: "#D0D5DD",
                      color: "#111827",
                      padding: 16,
                      borderRadius: 8,
                      fontSize: baseFont,
                    }}
                    placeholder="MM/YY"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="number-pad"
                    maxLength={5}
                    value={cardData.expiry}
                    onChangeText={(text) => updateField("expiry", formatExpiry(text))}
                    returnKeyType="next"
                  />
                </View>

                <View style={{ flex: 1, marginBottom: 16 }}>
                  <Text
                    style={{ fontSize: labelFont, fontWeight: "600", color: "#111827", marginBottom: 8 }}
                  >
                    CVV
                  </Text>
                  <TextInput
                    style={{
                      borderWidth: 1,
                      borderColor: "#D0D5DD",
                      color: "#111827",
                      padding: 16,
                      borderRadius: 8,
                      fontSize: baseFont,
                    }}
                    placeholder="123"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={4}
                    value={cardData.cvv}
                    onChangeText={(text) => updateField("cvv", text.replace(/\D/g, ""))}
                    returnKeyType="done"
                  />
                </View>
              </View>

              {/* SAVE BUTTON */}
              <TouchableOpacity
                onPress={handleSave}
                disabled={loading}
                activeOpacity={0.85}
                style={{
                  backgroundColor: "#CF2526",
                  opacity: loading ? 0.7 : 1,
                  paddingVertical: 16,
                  borderRadius: 14,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  marginTop: 8,
                  marginBottom: 16,
                }}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="card-outline" size={22} color="#fff" />
                    <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700", marginLeft: 8 }}>
                      Save Card
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
};

export default PaymentMethods;