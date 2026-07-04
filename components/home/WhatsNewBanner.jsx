import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ImageBackground,
  Dimensions,
} from "react-native";
import * as Animatable from "react-native-animatable";
import { useRouter } from "expo-router";
import { Fonts } from "../../constants/Typography";
import home1 from "../../assets/images/home1.png";
import homesubimage from "../../assets/images/homesubimage.png";
import homehandisubimage from "../../assets/images/homehandisubimage.png";
import homerollsubimage from "../../assets/images/homerollsubimage.png";

const { width: screenWidth } = Dimensions.get("window");

const getBannerSize = (compact) => {
  const horizontalPad = compact ? 32 : 24;
  const width = screenWidth - horizontalPad;
  const heightRatio = compact ? 140 : 160;
  return { width, height: (width * heightRatio) / 350 };
};

const carouselBanners = [
  {
    id: 1,
    image: home1,
    subImage: homesubimage,
    discount: "50",
    title: "Tasty Hyderabadi",
    subtitle: "& sindhi biryani",
  },
  {
    id: 2,
    image: home1,
    subImage: homehandisubimage,
    discount: "30",
    title: "Special Karachi",
    subtitle: "biryani deal",
  },
  {
    id: 3,
    image: home1,
    subImage: homerollsubimage,
    discount: "40",
    title: "Hot & Crispy",
    subtitle: "fried chicken",
  },
];

export default function WhatsNewBanner({ showTitle = true, compact = false }) {
  const router = useRouter();
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  const { width: bannerWidth, height: bannerHeight } = getBannerSize(compact);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentBannerIndex((prev) =>
        prev === carouselBanners.length - 1 ? 0 : prev + 1
      );
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const banner = carouselBanners[currentBannerIndex];

  const renderBannerText = () => {
    if (banner.id === 1) {
      return (
        <View style={{ marginTop: 4, maxWidth: screenWidth * 0.45 }}>
          <Text
            style={{
              fontSize: screenWidth * 0.032,
              fontFamily: Fonts.Shrikhand,
              fontStyle: "italic",
              textTransform: "uppercase",
              letterSpacing: 0.36,
              lineHeight: screenWidth * 0.04,
              color: "#FFFFFF",
            }}
          >
            Tasty Hyderabadi
          </Text>
          <Text
            style={{
              fontSize: screenWidth * 0.032,
              fontFamily: Fonts.Shrikhand,
              fontStyle: "italic",
              textTransform: "uppercase",
              letterSpacing: 0.36,
              lineHeight: screenWidth * 0.04,
              color: "#FFFFFF99",
            }}
          >
            {banner.subtitle}
          </Text>
        </View>
      );
    }
    return (
      <View style={{ marginTop: 4, maxWidth: screenWidth * 0.45 }}>
        <Text
          style={{
            fontSize: screenWidth * 0.032,
            fontFamily: Fonts.Shrikhand,
            fontStyle: "italic",
            textTransform: "uppercase",
            letterSpacing: 0.36,
            lineHeight: screenWidth * 0.04,
          }}
        >
          <Text style={{ color: "#FFFFFF" }}>{banner.title}</Text>
          {"\n"}
          <Text style={{ color: "#FFFFFF99" }}>{banner.subtitle}</Text>
        </Text>
      </View>
    );
  };

  return (
    <View style={{ width: "100%", alignItems: "center", marginBottom: compact ? 0 : 8 }}>
      {showTitle && (
        <View className="px-1 mb-4 self-stretch">
          <Text
            className="text-2xl font-bold italic"
            style={{ fontFamily: Fonts.Shrikhand, color: "#1F2937" }}
          >
            Whats New Here
          </Text>
          <View className="mt-1 w-20 h-[3px] bg-[#CF2526] rounded-full" />
        </View>
      )}

      <View
        className="rounded-2xl overflow-hidden relative"
        style={{
          width: bannerWidth,
          height: bannerHeight,
          alignSelf: "center",
        }}
      >
        <ImageBackground
          source={banner.image}
          className="w-full h-full absolute"
          resizeMode="cover"
        />

        <Animatable.View
          key={`text-${currentBannerIndex}`}
          animation={{
            0: { opacity: 0, translateX: -30, scale: 0.9 },
            1: { opacity: 1, translateX: 0, scale: 1 },
          }}
          duration={700}
          easing="ease-out"
          className="absolute z-10 justify-center"
          style={{
            left: screenWidth * 0.04,
            top: 0,
            bottom: 0,
            maxWidth: screenWidth * 0.45,
          }}
        >
          <Text
            className="font-bold uppercase italic"
            style={{
              color: "#D42129",
              fontSize: screenWidth * 0.06,
              fontFamily: Fonts.Shrikhand,
              letterSpacing: 0.72,
              lineHeight: screenWidth * 0.07,
            }}
          >
            {banner.discount}% OFF
          </Text>
          {renderBannerText()}
          <TouchableOpacity
            className="mt-3 self-start rounded-full px-4 py-2"
            style={{ backgroundColor: "#D42129" }}
            activeOpacity={0.8}
            onPress={() => router.push("/(tabs)/home")}
          >
            <Text
              className="text-white text-sm font-bold uppercase"
              style={{ fontFamily: Fonts.Shrikhand, letterSpacing: 0.42 }}
            >
              Order Now
            </Text>
          </TouchableOpacity>
        </Animatable.View>

        <Animatable.View
          key={`image-${currentBannerIndex}`}
          animation={{
            0: { opacity: 0, translateX: 30, scale: 0.85 },
            1: { opacity: 1, translateX: 0, scale: 1 },
          }}
          duration={700}
          easing="ease-out"
          className="absolute top-0 bottom-0 right-0 justify-center items-center z-0"
          style={{ width: bannerWidth * 0.4 }}
        >
          <Image source={banner.subImage} className="w-full h-full" resizeMode="contain" />
        </Animatable.View>
      </View>

      <View
        className="flex-row justify-center items-center gap-2"
        style={{ marginTop: compact ? 10 : 14, width: bannerWidth }}
      >
        {carouselBanners.map((_, index) => (
          <TouchableOpacity
            key={index}
            onPress={() => setCurrentBannerIndex(index)}
            className="h-2 rounded"
            style={{
              width: index === currentBannerIndex ? 24 : 8,
              backgroundColor: index === currentBannerIndex ? "#D42129" : "#E5E7EB",
            }}
          />
        ))}
      </View>
    </View>
  );
}
