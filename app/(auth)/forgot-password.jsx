import { View, Text, TextInput, TouchableOpacity, Image, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Fonts } from "../../constants/Typography";
import logo from "../../assets/images/logo.png";
import { useEffect, useState } from "react";
import { useToast } from "../../store/toastContext";
import {
  sendPasswordResetLink,
  mapPasswordResetError,
  RESEND_COOLDOWN_SECONDS,
  PASSWORD_RESET_SENDER_HINT,
} from "../../utils/passwordReset";

export default function ForgotPassword() {
  const router = useRouter();
  const { showSuccess, showError, showInfo } = useToast();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentOnce, setSentOnce] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const sendResetLink = async (isResend = false) => {
    const trimmed = email.trim().toLowerCase();

    if (!trimmed) {
      showError("Please enter your email");
      return;
    }

    if (!isValidEmail(trimmed)) {
      showError("Please enter a valid email address");
      return;
    }

    if (loading) return;

    if (isResend && cooldown > 0) {
      showInfo(`You can resend again in ${cooldown}s`);
      return;
    }

    try {
      setLoading(true);
      if (isResend) {
        showInfo("Sending a fresh reset link…");
      }

      const data = await sendPasswordResetLink(trimmed);
      setSentOnce(true);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      showSuccess(data.msg || "Reset link sent! Check your email.");
    } catch (err) {
      console.error("Forgot Password Error:", err);
      showError(mapPasswordResetError(err));
    } finally {
      setLoading(false);
    }
  };

  const resendDisabled = loading || cooldown > 0;

  return (
    <SafeAreaView className="flex-1 bg-white px-6">
      <View className="items-center mt-6 mb-10">
        <Image source={logo} className="w-28 h-28" resizeMode="contain" />
      </View>

      <View className="flex-1">
        <Text
          style={{
            fontFamily: "Shrikhand",
            fontWeight: "400",
            fontStyle: "italic",
            fontSize: 20,
            lineHeight: 20,
            letterSpacing: -0.4,
            color: "#D42129",
            textAlign: "center",
            marginBottom: 12,
          }}
        >
          Forgot Password
        </Text>

        <Text
          style={{
            fontFamily: Fonts.Poppins.Regular,
            fontSize: 14,
            color: "#666666",
            textAlign: "center",
            marginBottom: 28,
            lineHeight: 20,
          }}
        >
          Enter the email you used to sign up. We will email a secure link that opens this app so
          you can set a new password.
        </Text>

        <TextInput
          placeholder="Enter your email"
          placeholderTextColor="#999"
          className="border border-gray-300 rounded-xl px-4 py-3 mb-4"
          style={{ fontFamily: Fonts.Urbanist.Regular }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
          editable={!loading}
        />

        {sentOnce ? (
          <View
            className="mb-5 px-4 py-3 rounded-xl border border-[#D42129]/20 bg-[#FFF5F5]"
          >
            <Text
              style={{
                fontFamily: Fonts.Poppins.Medium,
                fontSize: 13,
                color: "#333",
                marginBottom: 6,
              }}
            >
              Email not showing up?
            </Text>
            <Text
              style={{
                fontFamily: Fonts.Poppins.Regular,
                fontSize: 12,
                color: "#666",
                lineHeight: 18,
              }}
            >
              • Check Inbox and Spam — mark as “Not spam” if needed{"\n"}
              • Sender: {PASSWORD_RESET_SENDER_HINT}{"\n"}
              • Tap the link on this phone with House of Chilly installed{"\n"}
              • Wait {RESEND_COOLDOWN_SECONDS}s between resends
            </Text>
          </View>
        ) : null}

        <TouchableOpacity
          onPress={() => sendResetLink(false)}
          disabled={loading}
          className={`py-4 rounded-2xl items-center ${loading ? "bg-[#D42129]/70" : "bg-[#D42129]"}`}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text
              style={{
                fontFamily: Fonts.Poppins.Medium,
                color: "#fff",
                fontSize: 14,
              }}
            >
              {sentOnce ? "Send again" : "Send reset link"}
            </Text>
          )}
        </TouchableOpacity>

        <View className="mt-5 items-center">
          <Text
            style={{
              fontFamily: Fonts.Poppins.Regular,
              color: "#666666",
              fontSize: 13,
              textAlign: "center",
            }}
          >
            Didn&apos;t receive the email?{" "}
            <Text
              onPress={() => !resendDisabled && sendResetLink(true)}
              style={{
                color: "#D42129",
                fontFamily: Fonts.Poppins.Medium,
                opacity: resendDisabled ? 0.45 : 1,
              }}
            >
              {cooldown > 0 ? `Resend (${cooldown}s)` : "Resend"}
            </Text>
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => router.back()}
          disabled={loading}
          className="mt-8 items-center"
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
      </View>
    </SafeAreaView>
  );
}
