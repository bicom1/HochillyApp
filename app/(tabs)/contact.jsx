import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  ScrollView,
  StatusBar,
  Platform,
} from "react-native";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import WhatsNewBanner from "../../components/home/WhatsNewBanner";
import ScreenHeader from "../../components/common/ScreenHeader";
import { PICKUP_ADDRESS } from "../../store/locationContext";
import { Fonts } from "../../constants/Typography";

const CONTACT_ITEMS = [
  {
    id: "address",
    title: "Address",
    value: PICKUP_ADDRESS,
    icon: "location-on",
    lib: "material",
    action: "address",
  },
  {
    id: "phone",
    title: "Phone",
    value: "+923318555546",
    icon: "phone-call",
    lib: "feather",
    action: "phone",
  },
  {
    id: "email",
    title: "Email",
    value: "info@houseofchill.pk",
    icon: "email",
    lib: "material",
    action: "email",
  },
];

export default function Contact() {
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push("/(tabs)/delivery");
    }
  };

  const handleAction = (action) => {
    if (action === "phone") Linking.openURL("tel:+923318555546");
    else if (action === "email") Linking.openURL("mailto:info@houseofchill.pk");
    else if (action === "address") {
      const url = Platform.select({
        ios: `maps:0,0?q=${encodeURIComponent(PICKUP_ADDRESS)}`,
        android: `geo:0,0?q=${encodeURIComponent(PICKUP_ADDRESS)}`,
      });
      Linking.openURL(url);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor="#f7f7f7" />

      <ScreenHeader title="Contact" onBack={handleBack} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.bannerWrap}>
          <WhatsNewBanner showTitle={false} compact />
        </View>

        {/* Individual contact boxes */}
        <View style={styles.boxesContainer}>
          {CONTACT_ITEMS.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.contactBox}
              onPress={() => handleAction(item.action)}
              activeOpacity={0.75}
            >
              {/* Icon */}
              <View style={styles.iconCircle}>
                {item.lib === "feather" ? (
                  <Feather name={item.icon} size={20} color="#fff" />
                ) : (
                  <MaterialIcons name={item.icon} size={22} color="#fff" />
                )}
              </View>

              {/* Centered title */}
              <Text style={styles.boxTitle}>{item.title}</Text>

              {/* Centered value */}
              <Text style={styles.boxValue} numberOfLines={2}>
                {item.value}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f7f7f7",
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    flexGrow: 1,
  },

  /* ── Banner ── */
  bannerWrap: {
    alignItems: "center",
    marginBottom: 16,
    width: "100%",
  },

  /* ── Contact boxes ── */
  boxesContainer: {
    gap: 10,
  },
  contactBox: {
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  iconCircle: {
    backgroundColor: "#CF2526",
    width: 44,
    height: 44,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  boxTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111",
    textAlign: "center",
    marginBottom: 3,
    fontFamily: Fonts.Poppins.Medium,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  boxValue: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 18,
    fontFamily: Fonts.Poppins.Regular,
  },
});