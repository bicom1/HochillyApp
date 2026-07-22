import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, Alert, TextInput, Image, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { doc, getDoc, collection, addDoc, serverTimestamp, query, where, getDocs } from "firebase/firestore";
import { db } from "../../config/firebaseConfig";
import ScreenHeader from "../../components/common/ScreenHeader";
import { useCart } from "../../store/cartContext";

const GOOGLE_REVIEW_URL =
  "https://www.google.com/maps/search/?api=1&query=House+of+Chilli+Islamabad&hl=en";

export default function Receipt() {
  const router = useRouter();
  const { orderId } = useLocalSearchParams();
  const { reorderFromOrder, getCartItemCount } = useCart();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Review State
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);

  useEffect(() => {
    if (orderId) {
      fetchOrderAndReview();
    }
  }, [orderId]);

  const fetchOrderAndReview = async () => {
    try {
      // Fetch Order
      const orderDoc = await getDoc(doc(db, "orders", orderId));
      if (orderDoc.exists()) {
        const orderData = { id: orderDoc.id, ...orderDoc.data() };
        setOrder(orderData);
        
        // Check if already reviewed
        const rvQuery = query(collection(db, "reviews"), where("orderId", "==", orderId));
        const rvSnap = await getDocs(rvQuery);
        if (!rvSnap.empty) {
          const rvData = rvSnap.docs[0].data();
          setRating(rvData.rating);
          setReviewText(rvData.comment || "");
          setHasReviewed(true);
        }
      } else {
        Alert.alert("Error", "Order not found");
        router.back();
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const openGoogleReview = async () => {
    try {
      await Linking.openURL(GOOGLE_REVIEW_URL);
    } catch {
      Alert.alert("Unable to open", "Could not open Google Maps. Please try again.");
    }
  };

  const handleSubmitReview = async () => {
    if (rating === 0) {
      Alert.alert("Rating Required", "Please select a star rating first.");
      return;
    }

    setSubmittingReview(true);
    try {
      await addDoc(collection(db, "reviews"), {
        orderId: order.id,
        userId: order.userId || "",
        email: order.email || "",
        restaurantId: order.restaurantId || "house-of-chilli",
        restaurantName: order.restaurantName || "House of Chilli",
        rating: rating,
        comment: reviewText.trim(),
        createdAt: serverTimestamp(),
      });
      setHasReviewed(true);
      Alert.alert(
        "Thank you!",
        "Your review was submitted. Would you also like to rate us on Google?",
        [
          { text: "Not now", style: "cancel" },
          { text: "Rate on Google", onPress: openGoogleReview },
        ]
      );
    } catch (error) {
      console.error(error);
      Alert.alert(
        "Could not save review",
        "You can still rate us on Google Maps.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Open Google", onPress: openGoogleReview },
        ]
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleReorder = () => {
    if (!order) return;
    const run = async (mode) => {
      const ok = await reorderFromOrder(order, { mode });
      if (ok) router.push("/(tabs)/favorites");
    };
    if (getCartItemCount() > 0) {
      Alert.alert(
        "Order again",
        "Replace your cart or add these items?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Add to cart", onPress: () => run("merge") },
          { text: "Replace cart", onPress: () => run("replace") },
        ]
      );
    } else {
      run("replace");
    }
  };

  const renderStars = () => {
    return (
      <View className="flex-row items-center justify-center space-x-2 my-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity
            key={star}
            disabled={hasReviewed}
            onPress={() => setRating(star)}
            className="p-1"
          >
            <Ionicons
              name={star <= rating ? "star" : "star-outline"}
              size={36}
              color={star <= rating ? "#f49b33" : "#d1d5db"}
            />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-white justify-center items-center">
        <ActivityIndicator size="large" color="#CF2526" />
        <Text className="text-gray-500 mt-4">Generating Receipt...</Text>
      </SafeAreaView>
    );
  }

  if (!order) return null;

  const orderDate = order.createdAt ? new Date(order.createdAt).toLocaleString() : "";
  const subtotal = order.totalAmount - (order.deliveryFee || 150) + (order.discount || 0);

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScreenHeader title="Digital Receipt" subtitle={orderDate} />

      <ScrollView className="flex-1 px-4 pt-6" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40}}>
        
        {/* Receipt Card */}
        <View className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6">
          <View className="items-center mb-6 border-b border-dashed border-gray-200 pb-6">
            <Text className="text-gray-500 uppercase tracking-widest text-xs font-bold">Order Number</Text>
            <Text className="text-2xl font-bold text-gray-800 tracking-wider mt-1">#{order.id.slice(-6).toUpperCase()}</Text>
          </View>

          <Text className="text-lg font-bold text-gray-800 mb-4">Order Details</Text>
          
          {order.items?.map((item, index) => (
            <View key={index} className="flex-row justify-between items-center mb-3">
              <View className="flex-row items-center flex-1">
                <View className="bg-gray-100 w-6 h-6 rounded items-center justify-center mr-3">
                  <Text className="text-xs font-bold text-gray-600">{item.quantity}x</Text>
                </View>
                <Text className="text-sm font-semibold text-gray-700 flex-1 pr-2" numberOfLines={2}>
                  {item.name}
                </Text>
              </View>
              <Text className="text-sm font-bold text-gray-800">Rs. {item.price * item.quantity}</Text>
            </View>
          ))}

          <View className="border-t border-gray-100 mt-4 pt-4">
            <View className="flex-row justify-between mb-2">
              <Text className="text-gray-500">Subtotal</Text>
              <Text className="text-gray-800 font-semibold">Rs. {subtotal}</Text>
            </View>
            <View className="flex-row justify-between mb-2">
              <Text className="text-gray-500">Delivery Fee</Text>
              <Text className="text-gray-800 font-semibold">Rs. {order.deliveryFee || 150}</Text>
            </View>
            {(order.discount > 0) && (
              <View className="flex-row justify-between mb-2">
                <Text className="text-gray-500">Discount</Text>
                <Text className="text-green-500 font-semibold">- Rs. {order.discount}</Text>
              </View>
            )}
            
            <View className="flex-row justify-between mt-4 pt-4 border-t border-dashed border-gray-200">
              <Text className="text-lg font-bold text-gray-800">Total Paid</Text>
              <Text className="text-2xl font-bold text-[#D42129]">Rs. {order.totalAmount}</Text>
            </View>
            <View className="items-end mt-1">
               <Text className="text-xs text-gray-400 capitalize bg-gray-100 px-2 py-1 rounded">{order.paymentMethod || 'Cash on Delivery'}</Text>
            </View>
          </View>
        </View>

        {/* Rating & Review Card */}
        <View className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6 items-center">
          <Text className="text-lg font-bold text-gray-800 mb-1">
            {hasReviewed ? "Your Review" : "How was your food?"}
          </Text>
          <Text className="text-sm text-gray-500 text-center mb-4">
            {hasReviewed ? "Thank you for your feedback!" : `Rate your experience with ${order.restaurantName || 'this order'}`}
          </Text>

          {renderStars()}

          {!hasReviewed ? (
            <View className="w-full mt-4">
              <TextInput
                className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-gray-800 min-h-[100px]"
                placeholder="Write your review here... (Optional)"
                multiline
                textAlignVertical="top"
                value={reviewText}
                onChangeText={setReviewText}
              />
              <TouchableOpacity
                onPress={handleSubmitReview}
                disabled={submittingReview}
                className="bg-[#CF2526] py-4 rounded-xl items-center mt-4 w-full shadow-md shadow-red-200"
              >
                {submittingReview ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white font-bold text-lg">Submit Review</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={openGoogleReview}
                className="mt-3 py-3 items-center flex-row justify-center"
              >
                <Ionicons name="logo-google" size={18} color="#CF2526" />
                <Text className="text-[#CF2526] font-semibold ml-2">
                  Rate on Google instead
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {reviewText.length > 0 && (
                <View className="bg-gray-50 p-4 rounded-xl w-full mt-4 border border-gray-100">
                  <Text className="text-gray-700 italic">"{reviewText}"</Text>
                </View>
              )}
              <TouchableOpacity
                onPress={openGoogleReview}
                className="mt-4 py-3 items-center flex-row justify-center"
              >
                <Ionicons name="logo-google" size={18} color="#CF2526" />
                <Text className="text-[#CF2526] font-semibold ml-2">
                  Also rate on Google
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        <TouchableOpacity
          onPress={handleReorder}
          className="bg-[#CF2526] py-4 rounded-2xl flex-row items-center justify-center mb-6 shadow-md"
          activeOpacity={0.88}
        >
          <Ionicons name="refresh" size={22} color="#fff" />
          <Text className="text-white font-bold text-lg ml-2">Order again</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}
