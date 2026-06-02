import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Formik } from "formik";
import Ionicons from "@expo/vector-icons/Ionicons";
import logo from "../../assets/images/logo.png";
import { Fonts } from "../../constants/Typography";
import { resetPasswordSchema } from "../../utils/resetPasswordSchema";
import {
  completePasswordReset,
  mapPasswordResetError,
  verifyResetCode,
} from "../../utils/passwordReset";
import { useToast } from "../../store/toastContext";

export default function ResetPassword() {
  const router = useRouter();
  const { oobCode: oobCodeParam } = useLocalSearchParams();
  const { showSuccess, showError } = useToast();

  const oobCode = Array.isArray(oobCodeParam) ? oobCodeParam[0] : oobCodeParam;

  const [checkingLink, setCheckingLink] = useState(!!oobCode);
  const [linkValid, setLinkValid] = useState(false);
  const [accountEmail, setAccountEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!oobCode) {
      setCheckingLink(false);
      setLinkValid(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        setCheckingLink(true);
        const email = await verifyResetCode(oobCode);
        if (!cancelled) {
          setAccountEmail(email);
          setLinkValid(true);
        }
      } catch (err) {
        if (!cancelled) {
          setLinkValid(false);
          showError(mapPasswordResetError(err));
        }
      } finally {
        if (!cancelled) setCheckingLink(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [oobCode, showError]);

  const handleSubmit = async (values) => {
    if (!oobCode || submitting) return;

    try {
      setSubmitting(true);
      const data = await completePasswordReset(oobCode, values.password);
      showSuccess(data.msg || "Password updated successfully");
      router.replace("/signin");
    } catch (err) {
      showError(mapPasswordResetError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingLink) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center px-6">
        <ActivityIndicator size="large" color="#D42129" />
        <Text
          style={{
            fontFamily: Fonts.Poppins.Regular,
            color: "#666",
            marginTop: 16,
            textAlign: "center",
          }}
        >
          Verifying your reset link…
        </Text>
      </SafeAreaView>
    );
  }

  if (!oobCode || !linkValid) {
    return (
      <SafeAreaView className="flex-1 bg-white px-6">
        <View className="items-center mt-6 mb-8">
          <Image source={logo} className="w-24 h-24" resizeMode="contain" />
        </View>
        <Text
          style={{
            fontFamily: "Shrikhand",
            fontSize: 20,
            color: "#D42129",
            textAlign: "center",
            marginBottom: 12,
          }}
        >
          Link not valid
        </Text>
        <Text
          style={{
            fontFamily: Fonts.Poppins.Regular,
            fontSize: 14,
            color: "#666",
            textAlign: "center",
            lineHeight: 22,
            marginBottom: 28,
          }}
        >
          Open the link from your email while this app is installed, or request a new reset email.
        </Text>
        <TouchableOpacity
          onPress={() => router.replace("/forgot-password")}
          className="py-4 rounded-2xl items-center bg-[#D42129] mb-3"
        >
          <Text style={{ fontFamily: Fonts.Poppins.Medium, color: "#fff" }}>
            Request new link
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.replace("/signin")} className="items-center py-2">
          <Text style={{ fontFamily: Fonts.Poppins.Regular, color: "#D42129" }}>
            Back to Sign In
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white px-6">
      <View className="items-center mt-6 mb-8">
        <Image source={logo} className="w-24 h-24" resizeMode="contain" />
      </View>

      <Text
        style={{
          fontFamily: "Shrikhand",
          fontSize: 20,
          color: "#D42129",
          textAlign: "center",
          marginBottom: 8,
        }}
      >
        Set new password
      </Text>
      {accountEmail ? (
        <Text
          style={{
            fontFamily: Fonts.Poppins.Regular,
            fontSize: 13,
            color: "#666",
            textAlign: "center",
            marginBottom: 24,
          }}
        >
          for {accountEmail}
        </Text>
      ) : null}

      <Formik
        initialValues={{ password: "", confirmPassword: "" }}
        validationSchema={resetPasswordSchema}
        onSubmit={handleSubmit}
      >
        {({
          handleChange,
          handleBlur,
          handleSubmit: formSubmit,
          values,
          errors,
          touched,
        }) => (
          <View>
            <Text
              style={{
                fontFamily: Fonts.Poppins.Medium,
                fontSize: 13,
                color: "#333",
                marginBottom: 6,
              }}
            >
              New password
            </Text>
            <View className="flex-row items-center border border-gray-300 rounded-xl px-4 mb-4">
              <TextInput
                placeholder="At least 6 characters"
                placeholderTextColor="#999"
                secureTextEntry={!showPassword}
                className="flex-1 py-3"
                style={{ fontFamily: Fonts.Urbanist.Regular }}
                onChangeText={handleChange("password")}
                onBlur={handleBlur("password")}
                value={values.password}
                editable={!submitting}
              />
              <TouchableOpacity onPress={() => setShowPassword((v) => !v)}>
                <Ionicons name={showPassword ? "eye-off" : "eye"} size={22} color="#999" />
              </TouchableOpacity>
            </View>
            {errors.password && touched.password ? (
              <Text style={{ color: "#D42129", fontSize: 12, marginBottom: 8, marginTop: -8 }}>
                {errors.password}
              </Text>
            ) : null}

            <Text
              style={{
                fontFamily: Fonts.Poppins.Medium,
                fontSize: 13,
                color: "#333",
                marginBottom: 6,
              }}
            >
              Confirm password
            </Text>
            <View className="flex-row items-center border border-gray-300 rounded-xl px-4 mb-6">
              <TextInput
                placeholder="Re-enter password"
                placeholderTextColor="#999"
                secureTextEntry={!showConfirm}
                className="flex-1 py-3"
                style={{ fontFamily: Fonts.Urbanist.Regular }}
                onChangeText={handleChange("confirmPassword")}
                onBlur={handleBlur("confirmPassword")}
                value={values.confirmPassword}
                editable={!submitting}
              />
              <TouchableOpacity onPress={() => setShowConfirm((v) => !v)}>
                <Ionicons name={showConfirm ? "eye-off" : "eye"} size={22} color="#999" />
              </TouchableOpacity>
            </View>
            {errors.confirmPassword && touched.confirmPassword ? (
              <Text style={{ color: "#D42129", fontSize: 12, marginBottom: 8, marginTop: -8 }}>
                {errors.confirmPassword}
              </Text>
            ) : null}

            <TouchableOpacity
              onPress={formSubmit}
              disabled={submitting}
              className={`py-4 rounded-2xl items-center ${submitting ? "bg-[#D42129]/70" : "bg-[#D42129]"}`}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={{ fontFamily: Fonts.Poppins.Medium, color: "#fff", fontSize: 14 }}>
                  Update password
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </Formik>

      <TouchableOpacity
        onPress={() => router.replace("/signin")}
        disabled={submitting}
        className="mt-8 items-center"
      >
        <Text style={{ fontFamily: Fonts.Poppins.Regular, color: "#D42129", fontSize: 14 }}>
          Back to Sign In
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
