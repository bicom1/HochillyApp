import { View, Text, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Fonts } from "../../constants/Typography";

export default function ScreenHeader({
  title,
  subtitle,
  onBack,
  showBack = true,
  rightElement,
  centerElement,
  className = "",
  titleClassName = "text-xl font-bold text-gray-900",
  useShrikhand = false,
}) {
  const router = useRouter();
  const handleBack = onBack || (() => router.back());

  return (
    <View
      className={`flex-row items-center justify-center px-5 py-4 border-b border-dashed border-gray-300 relative bg-white ${className}`}
    >
      {showBack ? (
        <TouchableOpacity
          onPress={handleBack}
          className="absolute left-5 p-2 rounded-full bg-white shadow-md z-10"
          activeOpacity={0.75}
        >
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
      ) : (
        <View className="absolute left-5 w-10" />
      )}

      <View className="items-center px-12 flex-1">
        {centerElement || (
          <>
            <Text
              className={`${titleClassName} text-center`}
              style={{
                fontFamily: useShrikhand ? Fonts.Shrikhand : Fonts.Poppins.Bold,
                fontStyle: useShrikhand ? "italic" : "normal",
              }}
              numberOfLines={2}
            >
              {title}
            </Text>
            {subtitle ? (
              <Text
                className="text-gray-500 text-xs mt-0.5 text-center"
                style={{ fontFamily: Fonts.Poppins.Regular }}
              >
                {subtitle}
              </Text>
            ) : null}
          </>
        )}
      </View>

      {rightElement ? (
        <View className="absolute right-5 z-10">{rightElement}</View>
      ) : (
        <View className="absolute right-5 w-10" />
      )}
    </View>
  );
}
