import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { signInWithEmailAndPassword } from "firebase/auth";
import { Formik } from "formik";

import { Fonts } from "../../constants/Typography";
import logo from "../../assets/images/logo.png";
import { useToast } from "../../store/toastContext";
import { auth } from "../../config/firebaseConfig";
import { ensureUserDocument } from "../../utils/userService";
import { getRouteForRole, persistSessionFromProfile } from "../../utils/authRouting";
import { resetPasswordSchema } from "../../utils/resetPasswordSchema";
import {
  sendForgotPasswordOtp,
  resendForgotPasswordOtp,
  verifyForgotPasswordOtp,
  resetPasswordWithToken,
  mapForgotPasswordError,
  RESEND_COOLDOWN_SECONDS,
  OTP_EXPIRY_MINUTES,
} from "../../utils/forgotPasswordApi";

const STEPS = { EMAIL: 1, OTP: 2, PASSWORD: 3 };

export default function ForgotPassword() {
  const router = useRouter();
  const { showSuccess, showError, showInfo } = useToast();

  const [step, setStep] = useState(STEPS.EMAIL);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const otpRef = useRef(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleSendOtp = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      showError("Please enter your email");
      return;
    }
    if (!isValidEmail(trimmed)) {
      showError("Please enter a valid email address");
      return;
    }

    try {
      setLoading(true);
      const data = await sendForgotPasswordOtp(trimmed);
      setEmail(trimmed);
      setStep(STEPS.OTP);
      setOtp("");
      setCooldown(RESEND_COOLDOWN_SECONDS);
      showSuccess(data.msg || "Verification code sent!");
      setTimeout(() => otpRef.current?.focus(), 300);
    } catch (err) {
      showError(mapForgotPasswordError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0) {
      showInfo(`You can resend again in ${cooldown}s`);
      return;
    }
    try {
      setLoading(true);
      const data = await resendForgotPasswordOtp(email);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setOtp("");
      showSuccess(data.msg || "New code sent!");
    } catch (err) {
      showError(mapForgotPasswordError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!/^\d{6}$/.test(otp.trim())) {
      showError("Enter the 6-digit code from your email");
      return;
    }
    try {
      setLoading(true);
      const data = await verifyForgotPasswordOtp(email, otp);
      setResetToken(data.resetToken);
      setStep(STEPS.PASSWORD);
      showSuccess(data.msg || "Code verified!");
    } catch (err) {
      showError(mapForgotPasswordError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetAndSignIn = async (values) => {
    try {
      setLoading(true);
      await resetPasswordWithToken(resetToken, values.password);

      const userCredentials = await signInWithEmailAndPassword(
        auth,
        email,
        values.password
      );
      const user = userCredentials.user;
      const userData = await ensureUserDocument(user, {
        email,
        authProvider: "email",
      });

      if (!userData) {
        showError("Password updated but could not load profile. Please sign in.");
        router.replace("/signin");
        return;
      }

      await persistSessionFromProfile(AsyncStorage, user, userData);
      showSuccess("Password updated! Welcome back.");
      router.replace(getRouteForRole(userData.role));
    } catch (err) {
      if (err?.code?.startsWith("auth/")) {
        showError("Password was reset. Please sign in manually.");
        router.replace("/signin");
        return;
      }
      showError(mapForgotPasswordError(err));
    } finally {
      setLoading(false);
    }
  };

  const stepIndicator = () => (
    <View className="flex-row justify-center mb-8 gap-2">
      {[1, 2, 3].map((n) => (
        <View
          key={n}
          style={{
            width: n === step ? 28 : 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: n <= step ? "#D42129" : "#E5E7EB",
          }}
        />
      ))}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="items-center mt-6 mb-6">
            <Image source={logo} className="w-28 h-28" resizeMode="contain" />
          </View>

          <Text
            style={{
              fontFamily: "Shrikhand",
              fontStyle: "italic",
              fontSize: 22,
              color: "#D42129",
              textAlign: "center",
              marginBottom: 8,
            }}
          >
            Forgot Password
          </Text>

          {stepIndicator()}

          {step === STEPS.EMAIL && (
            <View className="flex-1">
              <Text
                style={{
                  fontFamily: Fonts.Poppins.Regular,
                  fontSize: 14,
                  color: "#666",
                  textAlign: "center",
                  marginBottom: 24,
                  lineHeight: 20,
                }}
              >
                Enter your registered email and we&apos;ll send a 6-digit verification
                code to reset your password.
              </Text>

              <Text
                style={{
                  fontFamily: Fonts.Poppins.Regular,
                  fontSize: 15,
                  fontWeight: "bold",
                  marginBottom: 4,
                }}
              >
                Email
              </Text>
              <View className="flex-row items-center border border-gray-300 rounded-xl px-3 mb-6">
                <Ionicons name="mail-outline" size={20} color="#666" />
                <TextInput
                  style={{
                    flex: 1,
                    fontFamily: Fonts.Urbanist.Medium,
                    paddingVertical: 12,
                    paddingHorizontal: 8,
                    color: "#333",
                  }}
                  placeholder="Enter your email"
                  placeholderTextColor="#999"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  editable={!loading}
                />
              </View>

              <TouchableOpacity
                onPress={handleSendOtp}
                disabled={loading}
                className={`py-4 rounded-2xl items-center ${loading ? "bg-[#D42129]/70" : "bg-[#D42129]"}`}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={{ fontFamily: Fonts.Poppins.Medium, color: "#fff" }}>
                    Send verification code
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          {step === STEPS.OTP && (
            <View className="flex-1">
              <Text
                style={{
                  fontFamily: Fonts.Poppins.Regular,
                  fontSize: 14,
                  color: "#666",
                  textAlign: "center",
                  marginBottom: 8,
                  lineHeight: 20,
                }}
              >
                We sent a 6-digit code to{"\n"}
                <Text style={{ fontFamily: Fonts.Poppins.Medium, color: "#333" }}>
                  {email}
                </Text>
              </Text>
              <Text
                style={{
                  fontFamily: Fonts.Poppins.Regular,
                  fontSize: 12,
                  color: "#999",
                  textAlign: "center",
                  marginBottom: 24,
                }}
              >
                Code expires in {OTP_EXPIRY_MINUTES} minutes
              </Text>

              <Text
                style={{
                  fontFamily: Fonts.Poppins.Regular,
                  fontSize: 15,
                  fontWeight: "bold",
                  marginBottom: 4,
                }}
              >
                Verification code
              </Text>
              <View className="flex-row items-center border border-gray-300 rounded-xl px-3 mb-6">
                <Ionicons name="keypad-outline" size={20} color="#666" />
                <TextInput
                  ref={otpRef}
                  style={{
                    flex: 1,
                    fontFamily: Fonts.Urbanist.Medium,
                    paddingVertical: 14,
                    paddingHorizontal: 8,
                    color: "#333",
                    fontSize: 22,
                    letterSpacing: 8,
                    textAlign: "center",
                  }}
                  placeholder="000000"
                  placeholderTextColor="#ccc"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={otp}
                  onChangeText={(v) => setOtp(v.replace(/\D/g, "").slice(0, 6))}
                  editable={!loading}
                />
              </View>

              <TouchableOpacity
                onPress={handleVerifyOtp}
                disabled={loading || otp.length !== 6}
                className={`py-4 rounded-2xl items-center mb-4 ${
                  loading || otp.length !== 6 ? "bg-[#D42129]/50" : "bg-[#D42129]"
                }`}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={{ fontFamily: Fonts.Poppins.Medium, color: "#fff" }}>
                    Verify code
                  </Text>
                )}
              </TouchableOpacity>

              <View className="items-center mb-4">
                <Text style={{ fontFamily: Fonts.Poppins.Regular, color: "#666", fontSize: 13 }}>
                  Didn&apos;t receive the code?{" "}
                  <Text
                    onPress={() => !loading && cooldown === 0 && handleResendOtp()}
                    style={{
                      color: "#D42129",
                      fontFamily: Fonts.Poppins.Medium,
                      opacity: loading || cooldown > 0 ? 0.45 : 1,
                    }}
                  >
                    {cooldown > 0 ? `Resend (${cooldown}s)` : "Resend OTP"}
                  </Text>
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => {
                  setStep(STEPS.EMAIL);
                  setOtp("");
                }}
                disabled={loading}
                className="items-center py-2"
              >
                <Text style={{ fontFamily: Fonts.Poppins.Regular, color: "#666" }}>
                  Change email
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {step === STEPS.PASSWORD && (
            <View className="flex-1">
              <Text
                style={{
                  fontFamily: Fonts.Poppins.Regular,
                  fontSize: 14,
                  color: "#666",
                  textAlign: "center",
                  marginBottom: 24,
                  lineHeight: 20,
                }}
              >
                Code verified! Set a new password and you&apos;ll be signed in automatically.
              </Text>

              <Formik
                initialValues={{ password: "", confirmPassword: "" }}
                validationSchema={resetPasswordSchema}
                onSubmit={handleResetAndSignIn}
              >
                {({
                  handleChange,
                  handleBlur,
                  handleSubmit,
                  values,
                  errors,
                  touched,
                }) => (
                  <View>
                    <Text
                      style={{
                        fontFamily: Fonts.Poppins.Regular,
                        fontSize: 15,
                        fontWeight: "bold",
                        marginBottom: 4,
                      }}
                    >
                      New password
                    </Text>
                    <View className="flex-row items-center border border-gray-300 rounded-xl px-3 mb-2">
                      <Ionicons name="lock-closed-outline" size={20} color="#666" />
                      <TextInput
                        style={{
                          flex: 1,
                          fontFamily: Fonts.Urbanist.Regular,
                          paddingVertical: 12,
                          paddingHorizontal: 8,
                          color: "#000",
                        }}
                        placeholder="At least 6 characters"
                        placeholderTextColor="#999"
                        secureTextEntry={!showPassword}
                        onChangeText={handleChange("password")}
                        onBlur={handleBlur("password")}
                        value={values.password}
                      />
                      <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                        <Ionicons
                          name={showPassword ? "eye-off" : "eye"}
                          size={20}
                          color="#666"
                        />
                      </TouchableOpacity>
                    </View>
                    {errors.password && touched.password && (
                      <Text style={{ color: "red", fontSize: 12, marginBottom: 8 }}>
                        {errors.password}
                      </Text>
                    )}

                    <Text
                      style={{
                        fontFamily: Fonts.Poppins.Regular,
                        fontSize: 15,
                        fontWeight: "bold",
                        marginBottom: 4,
                        marginTop: 8,
                      }}
                    >
                      Confirm password
                    </Text>
                    <View className="flex-row items-center border border-gray-300 rounded-xl px-3 mb-2">
                      <Ionicons name="lock-closed-outline" size={20} color="#666" />
                      <TextInput
                        style={{
                          flex: 1,
                          fontFamily: Fonts.Urbanist.Regular,
                          paddingVertical: 12,
                          paddingHorizontal: 8,
                          color: "#000",
                        }}
                        placeholder="Re-enter password"
                        placeholderTextColor="#999"
                        secureTextEntry={!showConfirm}
                        onChangeText={handleChange("confirmPassword")}
                        onBlur={handleBlur("confirmPassword")}
                        value={values.confirmPassword}
                      />
                      <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)}>
                        <Ionicons
                          name={showConfirm ? "eye-off" : "eye"}
                          size={20}
                          color="#666"
                        />
                      </TouchableOpacity>
                    </View>
                    {errors.confirmPassword && touched.confirmPassword && (
                      <Text style={{ color: "red", fontSize: 12, marginBottom: 8 }}>
                        {errors.confirmPassword}
                      </Text>
                    )}

                    <TouchableOpacity
                      onPress={handleSubmit}
                      disabled={loading}
                      className={`py-4 rounded-2xl items-center mt-4 ${loading ? "bg-[#D42129]/70" : "bg-[#D42129]"}`}
                    >
                      {loading ? (
                        <ActivityIndicator color="#fff" />
                      ) : (
                        <Text style={{ fontFamily: Fonts.Poppins.Medium, color: "#fff" }}>
                          Reset password & sign in
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </Formik>
            </View>
          )}

          <TouchableOpacity
            onPress={() => router.replace("/signin")}
            disabled={loading}
            className="mt-8 mb-6 items-center"
          >
            <Text
              style={{
                fontFamily: Fonts.Poppins.Regular,
                color: "#D42129",
                fontSize: 14,
                opacity: loading ? 0.5 : 1,
              }}
            >
              Back to Sign In
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
