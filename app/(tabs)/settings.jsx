import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
  Image,
  Linking,
  Platform,
} from "react-native";
import React, { useState, useEffect } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { signOut } from "firebase/auth";
import { auth, db } from "../../config/firebaseConfig";
import { doc, getDoc } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "@react-navigation/native";
import { useCart } from "../../store/cartContext";
import { useToast } from "../../store/toastContext";
import { isAdminRole } from "../../utils/authRouting";

const GOOGLE_REVIEW_URL =
  "https://www.google.com/maps/search/?api=1&query=House+of+Chilli+Islamabad&hl=en";

const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.houseofchilly.app";

const openRateApp = async () => {
  try {
    if (Platform.OS === "android") {
      await Linking.openURL(PLAY_STORE_URL);
      return;
    }
    await Linking.openURL(GOOGLE_REVIEW_URL);
  } catch {
    await Linking.openURL(GOOGLE_REVIEW_URL);
  }
};

const Settings = () => {
  const router = useRouter();
  const { clearCartForLogout } = useCart();
  const { showSuccess, showError, showInfo } = useToast();
  const [userEmail, setUserEmail] = useState(null);
  const [userName, setUserName] = useState("");
  const [profileImage, setProfileImage] = useState(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState("customer");

  // Reload user data when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadUserData();
    }, [])
  );

  useEffect(() => {
    loadUserData();
    loadSettings();
  }, []);

  const loadUserData = async () => {
    try {
      const isGuest = (await AsyncStorage.getItem("isGuest")) === "true";
      if (isGuest) {
        setUserEmail(null);
        setUserName("");
        setProfileImage(null);
        setUserRole("customer");
        return;
      }

      const email = await AsyncStorage.getItem("userEmail");
      const name = await AsyncStorage.getItem("userName");
      const savedImage = await AsyncStorage.getItem("userProfileImage");
      const role = await AsyncStorage.getItem("userRole");

      setUserEmail(email);
      setUserRole(role || "customer");
      setUserName(name || "");
      setProfileImage(savedImage);

      const uid = await AsyncStorage.getItem("userId");
      if (uid) {
        const snap = await getDoc(doc(db, "users", uid));
        if (snap.exists()) {
          const userData = snap.data();
          if (userData.fullName) {
            setUserName(userData.fullName);
            await AsyncStorage.setItem("userName", userData.fullName);
          }
          if (userData.profileImage) {
            setProfileImage(userData.profileImage);
            await AsyncStorage.setItem("userProfileImage", userData.profileImage);
          }
        }
      }
    } catch (error) {
      console.error("Error loading user data:", error);
    }
  };

  const loadSettings = async () => {
    const notifications = await AsyncStorage.getItem("notificationsEnabled");
    const email = await AsyncStorage.getItem("emailUpdates");
    setNotificationsEnabled(notifications !== "false");
    setEmailUpdates(email !== "false");
  };

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel", onPress: () => showInfo("Sign out cancelled") },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          try {
            setLoading(true);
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
              "cart",
              "restaurantId",
              "lastSelectedMenuItem",
            ]);
            showSuccess("Signed out successfully");
            router.replace("/(auth)/signin");
          } catch (error) {
            showError("Failed to sign out. Please try again.");
          } finally {
            setLoading(false);
          }
        },
      },
    ]);
  };

  const SettingItem = ({ icon, title, subtitle, onPress, rightElement, iconColor }) => (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.7 : 1}
      className="flex-row items-center justify-between bg-white rounded-xl p-4 mb-3 mx-4 shadow-sm"
      style={{
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 3,
      }}
    >
      <View className="flex-row items-center flex-1">
        <Ionicons name={icon} size={24} color={iconColor || "#CF2526"} className="mr-3" />
        <View className="flex-1">
          <Text className="text-black text-base font-semibold">{title}</Text>
          {subtitle && (
            <Text className="text-[#666666] text-sm mt-1">{subtitle}</Text>
          )}
        </View>
      </View>
      {rightElement}
    </TouchableOpacity>
  );

  if (!userEmail) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F5F5] justify-center items-center px-8">
        <Ionicons name="person-outline" size={56} color="#CF2526" />
        <Text className="text-xl font-bold text-gray-900 mt-4">Guest</Text>
        <Text className="text-sm text-gray-500 text-center mt-2 mb-6">
          Sign in to manage your profile, addresses, and settings.
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/(auth)/signin")}
          className="bg-[#CF2526] px-8 py-3 rounded-xl w-full"
        >
          <Text className="text-white font-bold text-center">Sign In</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push("/(auth)/signup")}
          className="mt-3 py-3 w-full"
        >
          <Text className="text-[#CF2526] font-semibold text-center">Create Account</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F5F5F5]">
      <ScrollView className="flex-1">
        {/* Profile Section */}
        <View className="mx-4 mb-6 items-center mt-4">
          {/* Dynamic Profile Image */}
          <View className="w-28 h-28 rounded-full mb-4 overflow-hidden bg-[#CF2526] items-center justify-center">
            {profileImage ? (
              <Image
                source={{ uri: profileImage }}
                className="w-full h-full"
                resizeMode="cover"
              />
            ) : (
              <Ionicons name="person" size={56} color="#fff" />
            )}
          </View>
          
          <Text className="text-lg font-bold text-black">
            {userName || "User"}
          </Text>
          <Text className="text-sm text-[#666666] mt-1 mb-5">
            {userEmail}
          </Text>
          
          <TouchableOpacity
            className="bg-white border border-[#CF2526] px-10 py-3 rounded-xl"
            onPress={() => router.push("/settings/edit-profile")}
          >
            <Text className="text-sm text-center text-[#666666] font-semibold">
              Edit Profile
            </Text>
          </TouchableOpacity>
        </View>

        {/* Settings Items */}
       <SettingItem
  icon="person-outline"
  iconColor="#CF2526"   
  title="Personal Information"
  subtitle="Manage your profile details"
  onPress={() => router.push("/settings/edit-profile")}
  rightElement={<Ionicons name="chevron-forward" size={20} color="#000" />}
/>


        <SettingItem
          icon="receipt-outline"
           iconColor="#CF2526"  
          title="My Orders"
          subtitle="History, receipts & order again"
          onPress={() => router.push("/settings/Myorders")}
          rightElement={<Ionicons name="chevron-forward" size={20} color="#000" />}
        />

        {isAdminRole(userRole) && (
          <>
            <View className="mx-4 mt-4 mb-2 px-1">
              <Text className="text-[#CF2526] text-xs font-bold uppercase tracking-wide">
                Staff tools
              </Text>
              <Text className="text-[#666666] text-xs mt-1">
                Manage the restaurant from the same app
              </Text>
            </View>
            <SettingItem
              icon="list-outline"
              iconColor="#CF2526"
              title="Manage all orders"
              subtitle="Accept, cook, ready — every order"
              onPress={() => router.push("/settings/manage-orders")}
              rightElement={<Ionicons name="chevron-forward" size={20} color="#000" />}
            />
            <SettingItem
              icon="restaurant-outline"
              iconColor="#CF2526"
              title="Manage menu"
              subtitle="Add, edit, or remove menu items"
              onPress={() => router.push("/settings/manage-menu")}
              rightElement={<Ionicons name="chevron-forward" size={20} color="#000" />}
            />
          </>
        )}

        <SettingItem
          icon="card-outline"
           iconColor="#CF2526"  
          title="Payment Methods"
          subtitle="Manage your payment options"
          onPress={() => router.push("/settings/payment-methods")}
          rightElement={<Ionicons name="chevron-forward" size={20} color="#000" />}
        />

        <SettingItem
          icon="location-outline"
           iconColor="#CF2526"  
          title="Saved Addresses"
          subtitle="Manage your delivery addresses"
          onPress={() => router.push("/settings/saved-addresses")}
          rightElement={<Ionicons name="chevron-forward" size={20} color="#000" />}
        />

        <SettingItem
          icon="help-circle-outline"
           iconColor="#CF2526"  
          title="Help & Support"
          subtitle="Get help or contact support"
          onPress={() => router.push("/settings/help-support")}
          rightElement={<Ionicons name="chevron-forward" size={20} color="#000" />}
        />

        <SettingItem
          icon="notifications-outline"
          iconColor="#CF2526"
          title="Push notifications"
          subtitle="Order status and delivery alerts"
          rightElement={
            <Switch
              value={notificationsEnabled}
              onValueChange={async (v) => {
                setNotificationsEnabled(v);
                await AsyncStorage.setItem(
                  "notificationsEnabled",
                  v ? "true" : "false"
                );
              }}
              trackColor={{ false: "#D1D5DB", true: "#FCA5A5" }}
              thumbColor={notificationsEnabled ? "#CF2526" : "#f4f3f4"}
            />
          }
        />

        <SettingItem
          icon="mail-outline"
          iconColor="#CF2526"
          title="Email notifications"
          subtitle="Profile updates and account emails"
          rightElement={
            <Switch
              value={emailUpdates}
              onValueChange={async (v) => {
                setEmailUpdates(v);
                await AsyncStorage.setItem("emailUpdates", v ? "true" : "false");
                if (v && userEmail) {
                  try {
                    const { sendProfileNotification } = await import(
                      "../../utils/forgotPasswordApi"
                    );
                    await sendProfileNotification({
                      email: userEmail,
                      name: userName,
                      type: "email_enabled",
                    });
                    showSuccess("Email notifications enabled. Check your inbox.");
                  } catch {
                    showInfo("Preference saved. Email service may be offline.");
                  }
                } else {
                  showInfo("Email notifications turned off");
                }
              }}
              trackColor={{ false: "#D1D5DB", true: "#FCA5A5" }}
              thumbColor={emailUpdates ? "#CF2526" : "#f4f3f4"}
            />
          }
        />

        <SettingItem
          icon="star-outline"
           iconColor="#CF2526"  
          title="Rate App"
          subtitle="Rate us on the app store & playstore"
          onPress={openRateApp}
          rightElement={<Ionicons name="chevron-forward" size={20} color="#000" />}
        />

        {/* Sign Out as a card */}
        <SettingItem
          icon="log-out-outline"
           iconColor="#CF2526" 
          title="Sign Out"
          rightElement={<Ionicons name="chevron-forward" size={20} color="#000" />}
          subtitle=""
          onPress={handleSignOut}
         
        />

        <View className="h-8" />
      </ScrollView>
    </SafeAreaView>
  );
};

export default Settings;