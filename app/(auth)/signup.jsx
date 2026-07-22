// import {
//   Image,
//   ScrollView,
//   StatusBar,
//   TouchableOpacity,
//   View,
//   Text,
//   TextInput,
//   Alert,
// } from "react-native";
// import { SafeAreaView } from "react-native-safe-area-context";
// import { createUserWithEmailAndPassword, getAuth } from "firebase/auth";
// import { doc, getFirestore, setDoc } from "firebase/firestore";
// import AsyncStorage from "@react-native-async-storage/async-storage";
// import { useRouter } from "expo-router";
// import { Formik } from "formik";
// import Ionicons from "@expo/vector-icons/Ionicons";
// import React, { useState } from "react";

// import logo from "../../assets/images/logo.png";
// import entryimg from "../../assets/images/Frame.png";
// import validationSchema from "../../utils/signupSchema";

// const Signup = () => {
//   const router = useRouter();
//   const auth = getAuth();
//   const db = getFirestore();
//   const [showPassword, setShowPassword] = useState(false);

//   const handleSignup = async (values) => {
//     try {
//       const userCredentials = await createUserWithEmailAndPassword(
//         auth,
//         values.email,
//         values.password
//       );

//       const user = userCredentials.user;

//       await setDoc(doc(db, "users", user.uid), {
//         email: values.email,
//         createdAt: new Date(),
//       });

//       await AsyncStorage.setItem("userEmail", values.email);

//       router.replace("/signin");
//     } catch (error) {
//       if (error.code === "auth/email-already-in-use") {
//         Alert.alert(
//           "Sign Up Failed",
//           "This email is already registered."
//         );
//       } else {
//         Alert.alert("Error", "Something went wrong. Try again.");
//       }
//     }
//   };

//   return (
//     <SafeAreaView className="flex-1 bg-[#2b2b2b]">
//       <StatusBar barStyle="light-content" backgroundColor="#2b2b2b" />

//       <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
//         <View className="px-4 pt-6 items-center flex-1">
//           {/* Logo */}
//           <Image source={logo} style={{ width: 240, height: 240 }} />

//           <Text className="text-white text-xl font-bold mt-2 mb-6 text-center">
//             Let’s Get You Started
//           </Text>

//           <View className="w-5/6">
//             <Formik
//               initialValues={{ email: "", password: "" }}
//               validationSchema={validationSchema}
//               onSubmit={handleSignup}
//             >
//               {({
//                 handleChange,
//                 handleBlur,
//                 handleSubmit,
//                 values,
//                 errors,
//                 touched,
//               }) => (
//                 <View>
//                   {/* Email */}
//                   <Text className="text-[#f49b33] mb-1 font-semibold">
//                     Email
//                   </Text>

//                   <View className="flex-row items-center border border-white rounded-lg px-3 mb-1">
//                     <Ionicons
//                       name="mail-outline"
//                       size={20}
//                       color="#f49b33"
//                     />
//                     <TextInput
//                       className="flex-1 px-3 py-3 text-white"
//                       placeholder="Enter your email"
//                       placeholderTextColor="#bdbdbd"
//                       keyboardType="email-address"
//                       onChangeText={handleChange("email")}
//                       onBlur={handleBlur("email")}
//                       value={values.email}
//                     />
//                   </View>

//                   {errors.email && touched.email && (
//                     <Text className="text-red-500 mb-2">
//                       {errors.email}
//                     </Text>
//                   )}

//                   {/* Password */}
//                   <Text className="text-[#f49b33] mb-1 font-semibold">
//                     Password
//                   </Text>

//                   <View className="flex-row items-center border border-white rounded-lg px-3 mb-1">
//                     <Ionicons
//                       name="lock-closed-outline"
//                       size={20}
//                       color="#f49b33"
//                     />

//                     <TextInput
//                       className="flex-1 px-3 py-3 text-white"
//                       placeholder="Enter your password"
//                       placeholderTextColor="#bdbdbd"
//                       secureTextEntry={!showPassword}
//                       onChangeText={handleChange("password")}
//                       onBlur={handleBlur("password")}
//                       value={values.password}
//                     />

//                     <TouchableOpacity
//                       onPress={() => setShowPassword(!showPassword)}
//                     >
//                       <Ionicons
//                         name={showPassword ? "eye-off" : "eye"}
//                         size={20}
//                         color="#bdbdbd"
//                       />
//                     </TouchableOpacity>
//                   </View>

//                   {errors.password && touched.password && (
//                     <Text className="text-red-500 mb-2">
//                       {errors.password}
//                     </Text>
//                   )}

//                   {/* Sign Up Button */}
//                   <TouchableOpacity
//                     onPress={handleSubmit}
//                     className="py-4 mb-4 bg-[#f49b33] rounded-2xl flex-row items-center justify-center"
//                     activeOpacity={0.85}
//                   >
//                     <Ionicons
//                       name="person-add"
//                       size={22}
//                       color="#2b2b2b"
//                     />
//                     <Text className="text-xl font-bold ml-2 text-[#2b2b2b]">
//                       Sign Up
//                     </Text>
//                   </TouchableOpacity>
//                 </View>
//               )}
//             </Formik>
//           </View>

//           {/* Navigate to Sign In */}
//           <TouchableOpacity
//             className="flex-row items-center mb-4"
//             onPress={() => router.push("/signin")}
//           >
//             <Text className="text-white font-semibold text-base">
//               Already a User?{" "}
//             </Text>
//             <Text className="text-base font-bold text-[#f49b33]">
//               Sign In
//             </Text>
//             <Ionicons
//               name="arrow-forward"
//               size={18}
//               color="#f49b33"
//               style={{ marginLeft: 4 }}
//             />
//           </TouchableOpacity>

//           {/* Bottom Image */}
//           <View className="w-full px-4 flex-1">
//             <Image
//               source={entryimg}
//               className="w-full h-full"
//               resizeMode="contain"
//             />
//           </View>
//         </View>
//       </ScrollView>
//     </SafeAreaView>
//   );
// };

// export default Signup;
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Keyboard,
  Image,
  StatusBar,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useToast } from "../../store/toastContext";
import { Formik } from "formik";
import Ionicons from "@expo/vector-icons/Ionicons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../config/firebaseConfig";
import { saveUserProfile } from "../../utils/userService";
import { SIGNUP_ROLES } from "../../utils/authRouting";

import { Fonts } from "../../constants/Typography";
import { normalizePhoneNumber } from "../../utils/phoneUtils";
import PhoneCountryInput from "../../components/common/PhoneCountryInput";
import logo from "../../assets/images/logo.png";
import validationSchema from "../../utils/signupSchema";
import { sendProfileNotification } from "../../utils/forgotPasswordApi";

const Signup = () => {
  const router = useRouter();
  const { showSuccess, showError } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [accountRole, setAccountRole] = useState("customer");
  const [roleOpen, setRoleOpen] = useState(false);

  const selectedRole =
    SIGNUP_ROLES.find((r) => r.id === accountRole) || SIGNUP_ROLES[0];

  const handleSignup = async (values) => {
    try {
      const userCredentials = await createUserWithEmailAndPassword(
        auth,
        values.email,
        values.password
      );
      const user = userCredentials.user;

      const firestoreRole =
        accountRole === "driver"
          ? "rider"
          : accountRole === "admin"
            ? "restaurant_admin"
            : accountRole;

      await saveUserProfile(user.uid, {
        email: values.email,
        fullName: values.name,
        phoneNumber: normalizePhoneNumber(values.phoneNumber),
        role: firestoreRole,
        authProvider: "email",
      });

      await AsyncStorage.setItem("userId", user.uid);
      await AsyncStorage.setItem("userEmail", values.email);
      await AsyncStorage.setItem("userName", values.name);
      await AsyncStorage.setItem(
        "userPhone",
        normalizePhoneNumber(values.phoneNumber)
      );
      await AsyncStorage.setItem("userRole", firestoreRole);
      await AsyncStorage.removeItem("isGuest");

      // Profile email notification (welcome) — best effort
      sendProfileNotification({
        email: values.email,
        name: values.name,
        type: "welcome",
      }).catch(() => {});

      showSuccess("Account created! Please sign in.");
      router.replace("/signin");
    } catch (error) {
      if (error.code === "auth/email-already-in-use") {
        showError("This email is already registered.");
      } else if (error.code === "auth/weak-password") {
        showError("Password should be at least 6 characters.");
      } else {
        showError(error.message || "Something went wrong. Try again.");
      }
    }
  };

  return (
    <SafeAreaView style={signupStyles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <KeyboardAwareScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          enableOnAndroid={true}
          enableAutomaticScroll={true}
          extraScrollHeight={Platform.OS === "ios" ? 20 : 80}
          keyboardOpeningTime={0}
        >
          <View style={signupStyles.container}>
            <Image source={logo} style={signupStyles.logo} resizeMode="contain" />
            <Text style={signupStyles.title}>Create account</Text>
            <Text style={signupStyles.subtitle}>Sign up to start ordering or delivering.</Text>

            <Formik
              initialValues={{ name: "", phoneNumber: "", email: "", password: "" }}
              validationSchema={validationSchema}
              onSubmit={handleSignup}
            >
              {({ handleChange, handleBlur, handleSubmit, values, errors, touched, isSubmitting }) => (
                <View style={{ width: "100%" }}>
                  <Text style={signupStyles.sectionLabel}>Account type</Text>
                  <TouchableOpacity
                    style={signupStyles.dropdown}
                    onPress={() => setRoleOpen((o) => !o)}
                    activeOpacity={0.88}
                  >
                    <View style={signupStyles.dropdownLeft}>
                      <View style={signupStyles.dropdownIconWrap}>
                        <Ionicons name={selectedRole.icon} size={18} color="#CF2526" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={signupStyles.dropdownLabel}>{selectedRole.label}</Text>
                        <Text style={signupStyles.dropdownDesc} numberOfLines={1}>
                          {selectedRole.desc}
                        </Text>
                      </View>
                    </View>
                    <Ionicons
                      name={roleOpen ? "chevron-up" : "chevron-down"}
                      size={20}
                      color="#6B7280"
                    />
                  </TouchableOpacity>

                  {roleOpen ? (
                    <View style={signupStyles.dropdownMenu}>
                      {SIGNUP_ROLES.map((r) => {
                        const selected = accountRole === r.id;
                        return (
                          <TouchableOpacity
                            key={r.id}
                            style={[
                              signupStyles.dropdownItem,
                              selected && signupStyles.dropdownItemActive,
                            ]}
                            onPress={() => {
                              setAccountRole(r.id);
                              setRoleOpen(false);
                            }}
                            activeOpacity={0.85}
                          >
                            <View
                              style={[
                                signupStyles.dropdownIconWrap,
                                selected && { backgroundColor: "#CF2526" },
                              ]}
                            >
                              <Ionicons
                                name={r.icon}
                                size={18}
                                color={selected ? "#fff" : "#CF2526"}
                              />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[
                                  signupStyles.dropdownLabel,
                                  selected && { color: "#CF2526" },
                                ]}
                              >
                                {r.label}
                              </Text>
                              <Text style={signupStyles.dropdownDesc}>{r.desc}</Text>
                            </View>
                            {selected ? (
                              <Ionicons name="checkmark-circle" size={20} color="#CF2526" />
                            ) : null}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : null}

                  <Text style={signupStyles.label}>Name</Text>
                  <View style={signupStyles.inputRow}>
                    <Ionicons name="person-outline" size={20} color="#6B7280" />
                    <TextInput
                      style={signupStyles.input}
                      placeholder="Your name"
                      placeholderTextColor="#9CA3AF"
                      onChangeText={handleChange("name")}
                      onBlur={handleBlur("name")}
                      value={values.name}
                      returnKeyType="next"
                    />
                  </View>
                  {errors.name && touched.name ? (
                    <Text style={signupStyles.errorText}>{errors.name}</Text>
                  ) : null}

                  <Text style={signupStyles.label}>Phone</Text>
                  <PhoneCountryInput
                    value={values.phoneNumber}
                    onChangeText={handleChange("phoneNumber")}
                    onBlur={handleBlur("phoneNumber")}
                    error={
                      errors.phoneNumber && touched.phoneNumber
                        ? errors.phoneNumber
                        : null
                    }
                    style={{ marginBottom: 8 }}
                  />

                  <Text style={signupStyles.label}>Email</Text>
                  <View style={signupStyles.inputRow}>
                    <Ionicons name="mail-outline" size={20} color="#6B7280" />
                    <TextInput
                      style={signupStyles.input}
                      placeholder="you@example.com"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      onChangeText={handleChange("email")}
                      onBlur={handleBlur("email")}
                      value={values.email}
                      returnKeyType="next"
                    />
                  </View>
                  {errors.email && touched.email ? (
                    <Text style={signupStyles.errorText}>{errors.email}</Text>
                  ) : null}

                  <Text style={signupStyles.label}>Password</Text>
                  <View style={signupStyles.inputRow}>
                    <Ionicons name="lock-closed-outline" size={20} color="#6B7280" />
                    <TextInput
                      style={signupStyles.input}
                      placeholder="Minimum 6 characters"
                      placeholderTextColor="#9CA3AF"
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      onChangeText={handleChange("password")}
                      onBlur={handleBlur("password")}
                      value={values.password}
                      returnKeyType="done"
                    />
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 6 }}>
                      <Ionicons name={showPassword ? "eye-off" : "eye"} size={20} color="#6B7280" />
                    </TouchableOpacity>
                  </View>
                  {errors.password && touched.password ? (
                    <Text style={signupStyles.errorText}>{errors.password}</Text>
                  ) : null}

                  <TouchableOpacity
                    onPress={handleSubmit}
                    disabled={isSubmitting}
                    style={[signupStyles.primaryBtn, isSubmitting && { opacity: 0.7 }]}
                    activeOpacity={0.9}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <>
                        <Text style={signupStyles.primaryBtnText}>Create account</Text>
                        <Ionicons name="arrow-forward" size={18} color="#fff" />
                      </>
                    )}
                  </TouchableOpacity>

                  <View style={signupStyles.footerRow}>
                    <Text style={signupStyles.footerText}>Already have an account?</Text>
                    <TouchableOpacity onPress={() => router.push("/signin")} activeOpacity={0.85}>
                      <Text style={signupStyles.footerLink}> Sign in</Text>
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

const signupStyles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    alignItems: "center",
  },
  logo: { width: 110, height: 64, marginTop: 18, marginBottom: 24 },
  title: { fontFamily: Fonts.Poppins.Medium, fontSize: 26, fontWeight: "800", color: "#111" },
  subtitle: {
    fontFamily: Fonts.Poppins.Regular,
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 24,
  },
  sectionLabel: {
    fontFamily: Fonts.Poppins.Medium,
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  dropdown: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 10,
  },
  dropdownLeft: { flexDirection: "row", alignItems: "center", flex: 1, gap: 10 },
  dropdownIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },
  dropdownLabel: {
    fontFamily: Fonts.Poppins.Medium,
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
  },
  dropdownDesc: {
    fontFamily: Fonts.Poppins.Regular,
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2,
  },
  dropdownMenu: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    marginBottom: 16,
    overflow: "hidden",
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  dropdownItemActive: { backgroundColor: "#FFF5F5" },
  label: { fontFamily: Fonts.Poppins.Regular, fontSize: 14, marginBottom: 6, fontWeight: "bold", color: "#111" },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  input: {
    flex: 1,
    fontFamily: Fonts.Urbanist.Medium,
    color: "#111",
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  errorText: { fontFamily: Fonts.Poppins.Regular, fontSize: 12, color: "#DC2626", marginTop: -6, marginBottom: 10 },
  primaryBtn: {
    backgroundColor: "#CF2526",
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    marginTop: 6,
  },
  primaryBtnText: { fontFamily: Fonts.Poppins.Medium, fontSize: 14, color: "#FFFFFF", fontWeight: "800" },
  footerRow: { flexDirection: "row", justifyContent: "center", marginTop: 18 },
  footerText: { fontFamily: Fonts.Poppins.Regular, color: "#6B7280", fontSize: 14 },
  footerLink: { fontFamily: Fonts.Poppins.Medium, color: "#CF2526", fontSize: 14, fontWeight: "800" },
});

export default Signup;