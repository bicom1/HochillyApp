import { useRouter } from "expo-router";
// import { Redirect } from "expo-router";
// import { useEffect, useState } from "react";
import {
  Image,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  View,
  ImageBackground,
  Text,
  // ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
// import AsyncStorage from "@react-native-async-storage/async-storage";
import { useToast } from "../store/toastContext";
import { clearSessionForGuest } from "../utils/authSession";
// import { ONBOARDING_KEY } from "../constants/onboarding";

const logo = require("../assets/images/logo.png");
const entryImg = require("../assets/images/Frame 1851040597.png");
const bgHome = require("../assets/images/bghome.png");

export default function Index() {
  const router = useRouter();
  const { showSuccess } = useToast();

  // --- Splash / onboarding temporarily disabled ---
  // const [ready, setReady] = useState(false);
  // const [showOnboarding, setShowOnboarding] = useState(false);
  // useEffect(() => {
  //   let cancelled = false;
  //   (async () => {
  //     try {
  //       await AsyncStorage.removeItem("hasSeenOnboarding");
  //       const seen = await AsyncStorage.getItem(ONBOARDING_KEY);
  //       if (!cancelled) setShowOnboarding(seen !== "true");
  //     } catch {
  //       if (!cancelled) setShowOnboarding(true);
  //     } finally {
  //       if (!cancelled) setReady(true);
  //     }
  //   })();
  //   return () => {
  //     cancelled = true;
  //   };
  // }, []);
  // if (!ready) {
  //   return (
  //     <View className="flex-1 bg-black items-center justify-center">
  //       <ActivityIndicator color="#CF2526" size="large" />
  //     </View>
  //   );
  // }
  // if (showOnboarding) {
  //   return <Redirect href="/onboarding" />;
  // }
  // --- end splash disable ---

  const handleGuest = async () => {
    await clearSessionForGuest();
    showSuccess("Continuing as guest");
    router.push("/home");
  };

  return (
    <SafeAreaView className="flex-1">
      <StatusBar barStyle="light-content" />

      <ImageBackground source={bgHome} className="flex-1" resizeMode="cover">
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View className="flex-1 justify-center items-center px-4">
            <View className="mb-6 items-center justify-center">
              <Image
                source={logo}
                className="w-[180px] h-[200px]"
                resizeMode="contain"
              />
            </View>

            <View className="w-3/4 mt-2">
              <TouchableOpacity
                onPress={() => router.push("/signup")}
                className="py-3 my-2 bg-[#D42129] rounded-xl"
                activeOpacity={0.85}
              >
                <Text className="text-lg font-semibold text-center text-white">
                  Sign Up
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleGuest}
                className="py-3 my-2 border-2 border-[#D42129] rounded-xl"
                activeOpacity={0.85}
              >
                <Text className="text-lg font-semibold text-white text-center">
                  Continue as Guest
                </Text>
              </TouchableOpacity>
            </View>

            <View className="flex-row items-center my-6 w-3/4">
              <View className="flex-1 h-[1px] bg-[#1fa649]" />
              <Text className="mx-3 text-white font-medium">OR</Text>
              <View className="flex-1 h-[1px] bg-[#1fa649]" />
            </View>

            <TouchableOpacity
              className="flex-row items-center"
              onPress={() => router.push("/signin")}
            >
              <Text className="text-white text-sm font-medium">Already a User?</Text>
              <Text className="text-[#D42129] text-sm font-semibold underline ml-1">
                Sign In
              </Text>
            </TouchableOpacity>

            <View className="flex-1 px-4 mt-8">
              <Image
                source={entryImg}
                className="w-full h-full"
                resizeMode="contain"
              />
            </View>
          </View>
        </ScrollView>
      </ImageBackground>
    </SafeAreaView>
  );
}
