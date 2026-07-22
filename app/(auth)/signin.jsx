import React, { useState, useEffect } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Keyboard,
  Image,
  StatusBar,
  ActivityIndicator,
  Platform,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { Formik } from "formik";
import Ionicons from "@expo/vector-icons/Ionicons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import * as Yup from "yup";
import { signInWithEmailAndPassword } from "firebase/auth";
import { GoogleAuthProvider, signInWithCredential } from "firebase/auth";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import * as AuthSession from "expo-auth-session";

import { auth } from "../../config/firebaseConfig";
import { ensureUserDocument } from "../../utils/userService";
import { getRouteForRole, persistSessionFromProfile } from "../../utils/authRouting";
import { useToast } from "../../store/toastContext";
import logo from "../../assets/images/logo.png";
import { Fonts } from "../../constants/Typography";

WebBrowser.maybeCompleteAuthSession();

const validationSchema = Yup.object().shape({
  email: Yup.string()
    .required("Email is required")
    .email("Invalid email format"),
  password: Yup.string()
    .required("Password is required")
    .min(6, "Password must be at least 6 characters"),
});

const Signin = () => {
  const router = useRouter();
  const { showSuccess, showError, showInfo } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const redirectUri = AuthSession.makeRedirectUri({
    scheme: "com.muhammadmaazkhan.houseofchilly",
    path: "redirect",
  });

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId:
      "146349655334-lhvp16r59baf6398i4epe6bmmavvlio7.apps.googleusercontent.com",
    androidClientId:
      "146349655334-9tk8tas5161jskn8an2gkpabagumccl7.apps.googleusercontent.com",
    iosClientId:
      "146349655334-eiqh0jq15t4e87potm2pu672jpfdj76q.apps.googleusercontent.com",
    redirectUri,
    scopes: ["profile", "email"],
  });

  useEffect(() => {
    if (response?.type === "success") {
      const { authentication } = response;
      if (authentication?.idToken) {
        handleGoogleSignIn(authentication);
      } else {
        setGoogleLoading(false);
        showError("No ID token received. Please try again.");
      }
    } else if (response?.type === "error") {
      console.error("❌ Google Error:", response.error);
      showError(response.error?.message || "Google sign-in failed. Please try again.");
      setGoogleLoading(false);
    } else if (response?.type === "cancel") {
      setGoogleLoading(false);
      showInfo("Sign in cancelled");
    }
  }, [response]);

  const handleGoogleSignIn = async (authentication) => {
    try {
      const credential = GoogleAuthProvider.credential(
        authentication.idToken,
        authentication.accessToken
      );
      const userCredential = await signInWithCredential(auth, credential);
      const user = userCredential.user;

      const userData = await ensureUserDocument(user, {
        authProvider: "google",
        fullName: user.displayName || "",
        profileImage: user.photoURL || "",
      });

      await persistSessionFromProfile(AsyncStorage, user, userData);
      if (user.photoURL) {
        await AsyncStorage.setItem("userProfileImage", user.photoURL);
      }

      setGoogleLoading(false);
      showSuccess("Signed in with Google");
      router.replace(getRouteForRole(userData?.role));
    } catch (error) {
      console.error("❌ Firebase Error:", error.code, error.message);
      let errorMessage = "Something went wrong. Please try again.";
      if (error.code === "auth/account-exists-with-different-credential") {
        errorMessage = "Account exists with different sign-in method.";
      } else if (error.code === "auth/invalid-credential") {
        errorMessage = "Invalid credentials. Please try again.";
      } else if (error.code === "auth/operation-not-allowed") {
        errorMessage = "Google sign-in not enabled. Contact support.";
      } else if (error.code === "auth/network-request-failed") {
        errorMessage = "Network error. Check your connection.";
      }
      showError(errorMessage);
      setGoogleLoading(false);
    }
  };

  const handleSignin = async (values) => {
    try {
      const userCredentials = await signInWithEmailAndPassword(
        auth,
        values.email,
        values.password
      );
      const user = userCredentials.user;
      const userData = await ensureUserDocument(user, {
        email: values.email,
        authProvider: "email",
      });
      if (!userData) {
        showError("Could not load user profile");
        return;
      }

      await persistSessionFromProfile(AsyncStorage, user, userData);
      showSuccess("Welcome back!");
      router.replace(getRouteForRole(userData.role));
    } catch (error) {
      let errorMessage = "Something went wrong. Please try again.";
      switch (error.code) {
        case "auth/wrong-password":
          errorMessage = "Incorrect password.";
          break;
        case "auth/user-not-found":
          errorMessage = "No account found with this email.";
          break;
        case "auth/invalid-credential":
          errorMessage = "Invalid email or password.";
          break;
        case "auth/too-many-requests":
          errorMessage = "Too many attempts. Try again later.";
          break;
        default:
          errorMessage = error.message || errorMessage;
      }
      showError(errorMessage);
    }
  };

  const handleGooglePress = () => {
    if (!request) {
      showInfo("Google Sign-In is initializing. Please wait…");
      return;
    }
    setGoogleLoading(true);
    promptAsync();
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <KeyboardAwareScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          enableOnAndroid={true}
          enableAutomaticScroll={true}
          extraScrollHeight={Platform.OS === "ios" ? 20 : 80}
          keyboardOpeningTime={0}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="px-6 pt-20 items-center flex-1">
            <Image
              source={logo}
              style={{
                width: 100,
                height: 60,
                resizeMode: "contain",
                marginBottom: 30,
              }}
            />
            <Text
              className="text-[28px] mb-4 italic"
              style={{
                fontFamily: Fonts.Shrikhand,
                fontWeight: "600",
                lineHeight: 28,
                letterSpacing: -0.56,
                textAlignVertical: "bottom",
                color: "#D42129",
              }}
            >
              Welcome Back
            </Text>
            <Text
              style={{
                fontFamily: Fonts.Poppins.Regular,
                fontSize: 14,
                color: "#666666",
                textAlign: "center",
                marginBottom: 25,
              }}
            >
              Please sign in to access your account.
            </Text>

            <Formik
              initialValues={{ email: "", password: "" }}
              validationSchema={validationSchema}
              onSubmit={handleSignin}
            >
              {({
                handleChange,
                handleBlur,
                handleSubmit,
                values,
                errors,
                touched,
                isSubmitting,
              }) => (
                <View className="w-full">
                  <Text
                    style={{
                      fontFamily: Fonts.Poppins.Regular,
                      fontSize: 15,
                      marginBottom: 4,
                      fontWeight: "bold",
                    }}
                  >
                    Email
                  </Text>
                  <View className="flex-row items-center border border-gray-300 rounded-xl px-3 mb-4">
                    <Ionicons name="mail-outline" size={20} color="#666" />
                    <TextInput
                      style={{
                        flex: 1,
                        fontFamily: Fonts.Urbanist.Medium,
                        color: "#666666",
                        paddingVertical: 12,
                        paddingHorizontal: 8,
                      }}
                      placeholder="Enter your email..."
                      placeholderTextColor="#666666"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      onChangeText={handleChange("email")}
                      onBlur={handleBlur("email")}
                      value={values.email}
                    />
                  </View>
                  {errors.email && touched.email && (
                    <Text
                      style={{
                        fontFamily: Fonts.Poppins.Regular,
                        fontSize: 12,
                        color: "red",
                        marginBottom: 4,
                      }}
                    >
                      {errors.email}
                    </Text>
                  )}

                  <Text
                    style={{
                      fontFamily: Fonts.Poppins.Regular,
                      fontSize: 15,
                      marginBottom: 4,
                      fontWeight: "bold",
                    }}
                  >
                    Password
                  </Text>
                  <View className="flex-row items-center border border-gray-300 rounded-xl px-3 mb-6">
                    <Ionicons name="lock-closed-outline" size={20} color="#666" />
                    <TextInput
                      style={{
                        flex: 1,
                        fontFamily: Fonts.Urbanist.Regular,
                        color: "#000",
                        paddingVertical: 12,
                        paddingHorizontal: 8,
                      }}
                      placeholder="Enter password..."
                      placeholderTextColor="#666666"
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      onChangeText={handleChange("password")}
                      onBlur={handleBlur("password")}
                      value={values.password}
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      <Ionicons
                        name={showPassword ? "eye-off" : "eye"}
                        size={20}
                        color="#666"
                      />
                    </TouchableOpacity>
                  </View>
                  {errors.password && touched.password && (
                    <Text
                      style={{
                        fontFamily: Fonts.Poppins.Regular,
                        fontSize: 12,
                        color: "red",
                        marginBottom: 4,
                      }}
                    >
                      {errors.password}
                    </Text>
                  )}

                  <View className="w-full items-end mb-4">
                    <TouchableOpacity
                      onPress={() => router.push("/forgot-password")}
                    >
                      <Text
                        style={{
                          fontFamily: Fonts.Poppins.Medium,
                          fontSize: 12,
                          lineHeight: 20,
                          color: "#344054",
                        }}
                      >
                        Forgot Password?
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    onPress={handleSubmit}
                    disabled={isSubmitting}
                    style={{
                      backgroundColor: "#D42129",
                      paddingVertical: 14,
                      borderRadius: 24,
                      alignItems: "center",
                      marginBottom: 30,
                      opacity: isSubmitting ? 0.6 : 1,
                    }}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text
                        style={{
                          fontFamily: Fonts.Poppins.Regular,
                          fontSize: 14,
                          color: "#FFFFFF",
                        }}
                      >
                        Sign In
                      </Text>
                    )}
                  </TouchableOpacity>

                  <View className="flex-row items-center my-4">
                    <View className="flex-1 h-[1px] bg-gray-300" />
                    <Text
                      style={{
                        fontFamily: Fonts.Poppins.Medium,
                        fontSize: 12,
                        color: "#666",
                        marginHorizontal: 8,
                      }}
                    >
                      OR
                    </Text>
                    <View className="flex-1 h-[1px] bg-gray-300" />
                  </View>

                  <TouchableOpacity
                    style={{
                      marginBottom: 16,
                      alignSelf: "center",
                      opacity: !request || googleLoading ? 0.6 : 1,
                    }}
                    activeOpacity={0.85}
                    disabled={!request || googleLoading}
                    onPress={handleGooglePress}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#fff",
                        borderRadius: 20,
                        paddingHorizontal: 24,
                        paddingVertical: 10,
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.1,
                        shadowRadius: 4,
                        elevation: 5,
                        borderWidth: 1,
                        borderColor: "#e0e0e0",
                      }}
                    >
                      {googleLoading ? (
                        <ActivityIndicator
                          size="small"
                          color="#DB4437"
                          style={{ marginRight: 10 }}
                        />
                      ) : (
                        <Image
                          source={{
                            uri: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Google_%22G%22_logo.svg/768px-Google_%22G%22_logo.svg.png",
                          }}
                          style={{ width: 22, height: 22, marginRight: 10 }}
                        />
                      )}
                      <Text
                        style={{
                          fontFamily: Fonts.Poppins.Medium,
                          fontSize: 14,
                          color: "#000000",
                        }}
                      >
                        Sign in with Google
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <View className="flex-row justify-center mt-10">
                    <Text
                      style={{
                        fontFamily: Fonts.Poppins.Regular,
                        color: "#666",
                        fontSize: 15,
                        fontWeight: "bold",
                      }}
                    >
                      Don't have an account?{" "}
                    </Text>
                    <TouchableOpacity onPress={() => router.push("/signup")}>
                      <Text
                        style={{
                          fontFamily: Fonts.Poppins.Medium,
                          color: "#D42129",
                          fontSize: 15,
                          fontWeight: "bold",
                        }}
                      >
                        Sign Up
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </Formik>
          </View>
        </KeyboardAwareScrollView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
};

export default Signin;