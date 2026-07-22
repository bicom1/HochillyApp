import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  ActivityIndicator,
  Image,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import React, { useState, useEffect } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../../config/firebaseConfig";
import { saveUserProfile } from "../../utils/userService";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as ImagePicker from "expo-image-picker";
import { useToast } from "../../store/toastContext";
import ScreenHeader from "../../components/common/ScreenHeader";
import {
  isValidPhoneNumber,
  normalizePhoneNumber,
  phoneValidationMessage,
} from "../../utils/phoneUtils";
import PhoneCountryInput from "../../components/common/PhoneCountryInput";
import { sendProfileNotification } from "../../utils/forgotPasswordApi";

const EditProfile = () => {
  const router = useRouter();
  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(false);
  const [userEmail, setUserEmail] = useState(null);
  const [profileImage, setProfileImage] = useState(null);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    deliveryAddress: "",
  });

  useEffect(() => {
    loadUserData();
    requestPermissions();
  }, []);

  const requestPermissions = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission Required",
        "Please grant photo library access to change your profile picture."
      );
    }
  };

  const loadUserData = async () => {
    try {
      const email = await AsyncStorage.getItem("userEmail");
      const name = await AsyncStorage.getItem("userName");
      const savedImage = await AsyncStorage.getItem("userProfileImage");

      setUserEmail(email);
      setProfileImage(savedImage);
      setFormData({
        fullName: name || "",
        email: email || "",
        phoneNumber: "",
        deliveryAddress: "",
      });

      const uid = await AsyncStorage.getItem("userId");
      if (uid) {
        const snap = await getDoc(doc(db, "users", uid));
        if (snap.exists()) {
          const userData = snap.data();
          setFormData({
            fullName: userData.fullName || userData.name || name || "",
            email: userData.email || email || "",
            phoneNumber: userData.phoneNumber || "",
            deliveryAddress: userData.deliveryAddress || "",
          });
          if (userData.profileImage) {
            setProfileImage(userData.profileImage);
          }
        }
      }
    } catch (error) {
      console.error("Error loading user data:", error);
    }
  };

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const imageUri = result.assets[0].uri;
        setProfileImage(imageUri);
        // Save to AsyncStorage for persistence
        await AsyncStorage.setItem("userProfileImage", imageUri);
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image. Please try again.");
    }
  };

  // Password can no longer be changed from this screen. Let the user know
  // via a toast that they need to sign in again to change it.
  const handlePasswordChangePress = () => {
    showError(
      "To change your password, please sign in again. From here you can only update your phone number and delivery address."
    );
  };

  const handleSaveProfile = async () => {
    if (!formData.fullName || !formData.email) {
      showError("Please fill in all required fields");
      return;
    }

    if (formData.phoneNumber?.trim() && !isValidPhoneNumber(formData.phoneNumber)) {
      showError(phoneValidationMessage);
      return;
    }

    try {
      setLoading(true);
      const uid =
        auth.currentUser?.uid || (await AsyncStorage.getItem("userId"));
      const email = await AsyncStorage.getItem("userEmail");

      if (!uid) {
        showError("Please sign in again");
        return;
      }

      const phone = formData.phoneNumber?.trim()
        ? normalizePhoneNumber(formData.phoneNumber)
        : "";

      await saveUserProfile(uid, {
        email: formData.email || email,
        fullName: formData.fullName,
        phoneNumber: phone,
        deliveryAddress: formData.deliveryAddress,
        profileImage: profileImage,
      });

      await AsyncStorage.setItem("userName", formData.fullName);
      if (phone) {
        await AsyncStorage.setItem("userPhone", phone);
      }
      if (profileImage) {
        await AsyncStorage.setItem("userProfileImage", profileImage);
      }

      const emailUpdates = (await AsyncStorage.getItem("emailUpdates")) !== "false";
      if (emailUpdates) {
        sendProfileNotification({
          email: formData.email || email,
          name: formData.fullName,
          type: "profile_updated",
        }).catch(() => {});
      }

      showSuccess("Profile updated successfully");
      router.back();
    } catch (error) {
      console.error("Error saving profile:", error);
      showError("Failed to save profile.");
    } finally {
      setLoading(false);
    }
  };

  if (!userEmail) {
    return (
      <SafeAreaView className="flex-1 bg-white justify-center items-center px-6">
        <View className="bg-gray-50 p-8 rounded-2xl items-center w-full">
          <Ionicons name="lock-closed" size={60} color="#CF2526" />
          <Text className="text-gray-900 text-xl font-bold mt-4">Sign In Required</Text>
          <TouchableOpacity
            onPress={() => router.push("/signin")}
            className="bg-[#CF2526] px-8 py-4 rounded-lg w-full mt-6"
          >
            <Text className="text-white text-lg font-bold text-center">Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top", "left", "right"]}>
      <ScreenHeader title="Edit Profile" />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="px-4 py-4">
            {/* Profile Picture */}
            <View className="items-center mb-6">
              <View className="w-24 h-24 rounded-full items-center justify-center mb-4 overflow-hidden bg-[#CF2526]">
                {profileImage ? (
                  <Image
                    source={{ uri: profileImage }}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                ) : (
                  <Ionicons name="person" size={48} color="#fff" />
                )}
              </View>
              <TouchableOpacity
                className="bg-white px-6 py-2 rounded-lg border border-[#CF2526]"
                onPress={handlePickImage}
                activeOpacity={0.8}
              >
                <Text className="text-[#666666] font-semibold">Change Your Photo</Text>
              </TouchableOpacity>
            </View>

            {/* Form Fields - All styled consistently */}
            <View className="mb-4">
              <Text className="text-gray-900 font-semibold mb-2 text-base">Full Name *</Text>
              <TextInput
                className="bg-white border border-gray-300 text-gray-900 p-4 rounded-lg text-base"
                placeholder="Enter your full name"
                placeholderTextColor="#9CA3AF"
                value={formData.fullName}
                onChangeText={(text) => setFormData({ ...formData, fullName: text })}
                returnKeyType="next"
              />
            </View>

            <View className="mb-4">
              <Text className="text-gray-900 font-semibold mb-2 text-base">Email *</Text>
              <TextInput
                className="bg-white border border-gray-300 text-gray-900 p-4 rounded-lg text-base"
                placeholder="Enter your email"
                placeholderTextColor="#9CA3AF"
                value={formData.email}
                onChangeText={(text) => setFormData({ ...formData, email: text })}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={false}
              />
            </View>

            <View className="mb-4">
              <Text className="text-gray-900 font-semibold mb-2 text-base">Password</Text>
              <TouchableOpacity
                onPress={handlePasswordChangePress}
                activeOpacity={0.8}
                className="bg-gray-50 border border-gray-300 p-4 rounded-lg flex-row items-center justify-between"
              >
                <Text className="text-[#CF2526] font-semibold text-base">Change Password</Text>
                <Ionicons name="key-outline" size={20} color="#CF2526" />
              </TouchableOpacity>
            </View>

            <View className="mb-4">
              <Text className="text-gray-900 font-semibold mb-2">Phone Number</Text>
              <PhoneCountryInput
                value={formData.phoneNumber}
                onChangeText={(text) =>
                  setFormData({ ...formData, phoneNumber: text })
                }
              />
            </View>

            <View className="mb-6">
              <Text className="text-gray-900 font-semibold mb-2 text-base">Delivery Address</Text>
              <TextInput
                className="bg-white border border-gray-300 text-gray-900 p-4 rounded-lg text-base"
                placeholder="Enter your delivery address"
                placeholderTextColor="#9CA3AF"
                value={formData.deliveryAddress}
                onChangeText={(text) => setFormData({ ...formData, deliveryAddress: text })}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>

            <TouchableOpacity
              onPress={handleSaveProfile}
              disabled={loading}
              activeOpacity={0.85}
              className="bg-[#CF2526] py-4 rounded-xl flex-row items-center justify-center mb-6"
              style={loading ? { opacity: 0.7 } : undefined}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={24} color="#fff" />
                  <Text className="text-white text-lg font-bold ml-2">Save Changes</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default EditProfile;