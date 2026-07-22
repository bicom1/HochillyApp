
import { View, Text, TouchableOpacity, Alert, ScrollView, ActivityIndicator } from "react-native";
import React, { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { signOut } from "firebase/auth";
import { auth } from "../../config/firebaseConfig";
import { fetchUserOrders } from "../../utils/orderService";
import { useCart } from "../../store/cartContext";
import { useToast } from "../../store/toastContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { isAdminRole, isDriverRole } from "../../utils/authRouting";

export default function Profile() {
  const router = useRouter();
  const { clearCartForLogout } = useCart();
  const { showSuccess, showError, showInfo } = useToast();
  const [userEmail, setUserEmail] = useState(null);
  const [userRole, setUserRole] = useState("customer");
  const [orderCount, setOrderCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserEmail = async () => {
      const isGuest = (await AsyncStorage.getItem("isGuest")) === "true";
      const email = await AsyncStorage.getItem("userEmail");
      const role = await AsyncStorage.getItem("userRole");

      // Guest must never show saved account details
      if (isGuest) {
        setUserEmail(null);
        setUserRole("customer");
        setOrderCount(0);
        setLoading(false);
        return;
      }

      setUserEmail(email);
      setUserRole(role || "customer");
    };

    fetchUserEmail();
  }, []);

  useEffect(() => {
    if (userEmail) {
      fetchUserStats();
    } else {
      setOrderCount(0);
      setLoading(false);
    }
  }, [userEmail]);

  const fetchUserStats = async () => {
    try {
      setLoading(true);
      const orders = await fetchUserOrders();
      setOrderCount(orders.length);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      "Confirm Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel",
          onPress: () => showInfo("Sign out cancelled"),
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            try {
              await clearCartForLogout();
              await signOut(auth);
              await AsyncStorage.multiRemove([
                "userId",
                "userEmail",
                "userName",
                "userPhone",
                "userRole",
                "userProfileImage",
                "isGuest",
              ]);
              setUserEmail(null);
              setOrderCount(0);
              showSuccess("Signed out successfully");
              router.push("/signin");
            } catch (error) {
              console.error("Logout error:", error);
              showError("Failed to sign out. Please try again.");
            }
          },
        },
      ]
    );
  };

  const handleMyOrders = () => {
    router.push("/settings/Myorders");
  };

  const handleCart = () => {
    router.push("/(tabs)/favorites");
  };

  const handleSettings = () => {
    router.push("/(tabs)/settings");
  };

  const handleDelivery = () => {
    router.push("/settings/Myorders");
  };

  const handleRiderPanel = () => {
    router.push("/rider");
  };

  const handleSignup = () => {
    router.push("/signup");
  };

  const handleSignin = () => {
    router.push("/signin");
  };

  return (
    <ScrollView className="flex-1 bg-[#2b2b2b]">
      {/* Header Section */}
      <View className="bg-[#CF2526] pt-16 pb-8 px-6 rounded-b-3xl">
        <View className="items-center">
          <View className="bg-white/20 p-4 rounded-full mb-4">
            <Ionicons name="person" size={60} color="#fff" />
          </View>
          <Text className="text-white text-2xl font-bold">
            {userEmail ? "Welcome Back!" : "Guest User"}
          </Text>
          {userEmail && (
            <Text className="text-white/80 text-sm mt-1">
              {userEmail}
            </Text>
          )}
          {isAdminRole(userRole) && (
            <View className="bg-white/25 px-3 py-1 rounded-full mt-2">
              <Text className="text-white text-xs font-bold">Staff · full access</Text>
            </View>
          )}
        </View>
      </View>

      {/* Content Section */}
      <View className="flex-1 px-6 pt-8 pb-6">
        {userEmail ? (
          <>
            {/* User Info Card */}
            <View className="bg-[#ffffff] rounded-2xl p-6 mb-6">
              <View className="flex-row items-center mb-4">
                <View className="bg-[#CF2526] p-2 rounded-full mr-3">
                  <Ionicons name="mail" size={20} color="#fff" />
                </View>
                <View className="flex-1">
                  <Text className="text-[#CF2526] text-sm font-semibold mb-1">
                    Email Address
                  </Text>
                  <Text className="text-white text-base" numberOfLines={1}>
                    {userEmail}
                  </Text>
                </View>
              </View>

              {/* Divider */}
              <View className="border-b border-[#5a5a5a] my-4" />

              {/* Stats */}
              {loading ? (
                <View className="py-4">
                  <ActivityIndicator size="small" color="#f49b33" />
                </View>
              ) : (
                <TouchableOpacity
                  className="items-center py-2"
                  onPress={handleMyOrders}
                >
                  <Text className="text-[#CF2526] text-3xl font-bold">
                    {orderCount}
                  </Text>
                  <Text className="text-gray-600 text-sm mt-1 font-medium">
                    Orders placed
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Action Buttons */}
            <View className="space-y-3">
              <TouchableOpacity 
                className="bg-[#474747] rounded-xl p-4 flex-row items-center justify-between"
                onPress={handleMyOrders}
              >
                <View className="flex-row items-center">
                  <Ionicons name="receipt" size={24} color="#f49b33" />
                  <View className="ml-3">
                    <Text className="text-white text-base font-semibold">
                      My Orders
                    </Text>
                    <Text className="text-white/60 text-xs mt-0.5">
                      History, tracking & order again
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={24} color="#f49b33" />
              </TouchableOpacity>

              <TouchableOpacity 
                className="bg-[#474747] rounded-xl p-4 flex-row items-center justify-between mt-3"
                onPress={handleCart}
              >
                <View className="flex-row items-center">
                  <Ionicons name="cart" size={24} color="#f49b33" />
                  <View className="ml-3">
                    <Text className="text-white text-base font-semibold">
                      My Cart
                    </Text>
                    <Text className="text-white/60 text-xs mt-0.5">
                      View items in your cart
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={24} color="#f49b33" />
              </TouchableOpacity>

              <TouchableOpacity 
                className="bg-[#474747] rounded-xl p-4 flex-row items-center justify-between mt-3"
                onPress={handleDelivery}
              >
                <View className="flex-row items-center">
                  <Ionicons name="bicycle" size={24} color="#f49b33" />
                  <View className="ml-3">
                    <Text className="text-white text-base font-semibold">
                      Delivery Tracking
                    </Text>
                    <Text className="text-white/60 text-xs mt-0.5">
                      Track your orders
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={24} color="#f49b33" />
              </TouchableOpacity>

              {isDriverRole(userRole) && (
                <TouchableOpacity
                  className="bg-[#474747] rounded-xl p-4 flex-row items-center justify-between mt-3"
                  onPress={handleRiderPanel}
                >
                  <View className="flex-row items-center">
                    <Ionicons name="bicycle" size={24} color="#f49b33" />
                    <View className="ml-3">
                      <Text className="text-white text-base font-semibold">Driver Dashboard</Text>
                      <Text className="text-white/60 text-xs mt-0.5">
                        Accept deliveries & share live location
                      </Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={24} color="#f49b33" />
                </TouchableOpacity>
              )}

              <TouchableOpacity 
                className="bg-[#474747] rounded-xl p-4 flex-row items-center justify-between mt-3"
                onPress={handleSettings}
              >
                <View className="flex-row items-center">
                  <Ionicons name="settings" size={24} color="#f49b33" />
                  <View className="ml-3">
                    <Text className="text-white text-base font-semibold">
                      Settings
                    </Text>
                    <Text className="text-white/60 text-xs mt-0.5">
                      Manage your preferences
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={24} color="#f49b33" />
              </TouchableOpacity>
            </View>

            {/* Quick Stats Card */}
            {!loading && orderCount > 0 && (
              <View className="bg-[#f49b33]/10 border border-[#f49b33]/30 rounded-xl p-4 mt-6">
                <View className="flex-row items-center">
                  <Ionicons name="trophy" size={24} color="#f49b33" />
                  <Text className="text-white ml-3 flex-1">
                    You have placed {orderCount} {orderCount === 1 ? "order" : "orders"} with us!
                  </Text>
                </View>
              </View>
            )}

            {/* Logout Button */}
            <TouchableOpacity
              onPress={handleLogout}
              className="bg-red-500/20 border-2 border-red-500 rounded-xl p-4 flex-row items-center justify-center mt-8"
            >
              <Ionicons name="log-out" size={24} color="#ef4444" />
              <Text className="text-red-500 text-lg font-bold ml-2">
                Logout
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            {/* Guest Welcome Card */}
            <View className="bg-[#474747] rounded-2xl p-6 mb-6">
              <View className="items-center">
                <View className="bg-[#f49b33]/20 p-4 rounded-full mb-4">
                  <Ionicons name="person-add" size={40} color="#f49b33" />
                </View>
                <Text className="text-white text-xl font-bold mb-2">
                  Join Us Today!
                </Text>
                <Text className="text-white/70 text-center text-sm">
                  Create an account to access exclusive features and manage your
                  bookings easily
                </Text>
              </View>
            </View>

            {/* Features List */}
            <View className="mb-6">
              <View className="flex-row items-center mb-4">
                <View className="bg-[#f49b33] p-2 rounded-full mr-3">
                  <Ionicons name="checkmark" size={20} color="#fff" />
                </View>
                <Text className="text-white text-base">
                  Save your favorite restaurants
                </Text>
              </View>
              <View className="flex-row items-center mb-4">
                <View className="bg-[#f49b33] p-2 rounded-full mr-3">
                  <Ionicons name="checkmark" size={20} color="#fff" />
                </View>
                <Text className="text-white text-base">
                  Track your booking history
                </Text>
              </View>
              <View className="flex-row items-center mb-4">
                <View className="bg-[#f49b33] p-2 rounded-full mr-3">
                  <Ionicons name="checkmark" size={20} color="#fff" />
                </View>
                <Text className="text-white text-base">
                  Get exclusive offers & deals
                </Text>
              </View>
              <View className="flex-row items-center mb-4">
                <View className="bg-[#f49b33] p-2 rounded-full mr-3">
                  <Ionicons name="checkmark" size={20} color="#fff" />
                </View>
                <Text className="text-white text-base">
                  Write and read restaurant reviews
                </Text>
              </View>
            </View>

            {/* Action Buttons */}
            <TouchableOpacity
              onPress={handleSignup}
              className="bg-[#f49b33] rounded-xl p-4 flex-row items-center justify-center mb-3"
            >
              <Ionicons name="person-add" size={24} color="#fff" />
              <Text className="text-white text-lg font-bold ml-2">
                Create Account
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSignin}
              className="bg-transparent border-2 border-[#f49b33] rounded-xl p-4 flex-row items-center justify-center"
            >
              <Ionicons name="log-in" size={24} color="#f49b33" />
              <Text className="text-[#f49b33] text-lg font-bold ml-2">
                Sign In
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
}