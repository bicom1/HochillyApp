/**
 * Splash / onboarding screens — TEMPORARILY DISABLED.
 * Renamed from onboarding.jsx (underscore = ignored by Expo Router).
 * To re-enable: rename to onboarding.jsx, uncomment Stack.Screen in _layout.jsx,
 * and uncomment the splash redirect block in app/index.jsx.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  ImageBackground,
  TouchableOpacity,
  StatusBar,
  StyleSheet,
  Animated,
  FlatList,
  Platform,
  useWindowDimensions,
  Easing,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Fonts } from "../constants/Typography";
import { ONBOARDING_KEY } from "../constants/onboarding";

const logo = require("../assets/images/logo.png");
const bgHome = require("../assets/images/bghome.png");

/** Four distinct home visuals — rise from bottom, then rotate in center */
const HOME_IMAGES = [
  require("../assets/images/home1.png"),
  require("../assets/images/homesubimage.png"),
  require("../assets/images/homehandisubimage.png"),
  require("../assets/images/homerollsubimage.png"),
];

const SLIDES = [
  {
    id: "1",
    title: "House of Chilly",
    subtitle: "Authentic flavours, cooked fresh — your new favourite kitchen.",
  },
  {
    id: "2",
    title: "Crave-worthy menu",
    subtitle: "Biryani, handi, rolls & more — browse deals and order in seconds.",
  },
  {
    id: "3",
    title: "Delivered hot",
    subtitle: "Track your rider live and enjoy food where you are.",
  },
];

/**
 * 4 images slide up from the bottom (staggered), then cycle/rotate in the center.
 */
function RisingRotatingGallery({ size, active }) {
  const rise = useRef(HOME_IMAGES.map(() => new Animated.Value(0))).current;
  const spin = useRef(new Animated.Value(0)).current;
  const [activeIdx, setActiveIdx] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const entered = useRef(false);

  const runEntrance = useCallback(() => {
    rise.forEach((v) => v.setValue(0));
    entered.current = false;

    Animated.stagger(
      90,
      rise.map((v) =>
        Animated.spring(v, {
          toValue: 1,
          friction: 7,
          tension: 48,
          useNativeDriver: true,
        })
      )
    ).start(() => {
      entered.current = true;
    });
  }, [rise]);

  useEffect(() => {
    if (active) runEntrance();
  }, [active, runEntrance]);

  // Continuous center rotation / cycle after entrance
  useEffect(() => {
    if (!active) return undefined;

    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 12000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();

    const cycle = setInterval(() => {
      if (!entered.current) return;
      Animated.parallel([
        Animated.timing(fade, { toValue: 0.25, duration: 220, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 0.92, duration: 220, useNativeDriver: true }),
      ]).start(() => {
        setActiveIdx((i) => (i + 1) % HOME_IMAGES.length);
        Animated.parallel([
          Animated.timing(fade, { toValue: 1, duration: 380, useNativeDriver: true }),
          Animated.spring(scale, {
            toValue: 1,
            friction: 6,
            tension: 60,
            useNativeDriver: true,
          }),
        ]).start();
      });
    }, 2600);

    return () => {
      loop.stop();
      clearInterval(cycle);
      spin.setValue(0);
    };
  }, [active, fade, scale, spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const orbitRadius = size * 0.34;

  return (
    <View style={[styles.galleryWrap, { width: size, height: size }]}>
      {/* Soft rotating ring of the 4 images */}
      <Animated.View
        style={[
          styles.orbit,
          { width: size, height: size, transform: [{ rotate }] },
        ]}
      >
        {HOME_IMAGES.map((src, i) => {
          const angle = (i / HOME_IMAGES.length) * Math.PI * 2 - Math.PI / 2;
          const x = Math.cos(angle) * orbitRadius;
          const y = Math.sin(angle) * orbitRadius;
          const translateY = rise[i].interpolate({
            inputRange: [0, 1],
            outputRange: [size * 1.15, 0],
          });
          const opacity = rise[i].interpolate({
            inputRange: [0, 0.4, 1],
            outputRange: [0, 0.5, 0.55],
          });

          return (
            <Animated.View
              key={`orbit-${i}`}
              style={[
                styles.orbitItem,
                {
                  width: size * 0.28,
                  height: size * 0.28,
                  left: size / 2 - size * 0.14 + x,
                  top: size / 2 - size * 0.14 + y,
                  opacity,
                  transform: [{ translateY }, { scale: rise[i] }],
                },
              ]}
            >
              <Image source={src} style={styles.orbitImg} resizeMode="cover" />
            </Animated.View>
          );
        })}
      </Animated.View>

      {/* Center featured image — cycles through all 4 */}
      <Animated.View
        style={[
          styles.centerCard,
          {
            width: size * 0.52,
            height: size * 0.52,
            opacity: fade,
            transform: [
              { scale },
              {
                translateY: rise[0].interpolate({
                  inputRange: [0, 1],
                  outputRange: [size * 0.9, 0],
                }),
              },
            ],
          },
        ]}
      >
        <Image
          source={HOME_IMAGES[activeIdx]}
          style={styles.centerImg}
          resizeMode="cover"
        />
      </Animated.View>
    </View>
  );
}

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: SCREEN_W, height: SCREEN_H } = useWindowDimensions();
  const listRef = useRef(null);
  const [index, setIndex] = useState(0);

  const gallerySize = useMemo(() => {
    const byW = SCREEN_W * 0.78;
    const byH = SCREEN_H * 0.36;
    return Math.min(Math.max(Math.min(byW, byH), 220), 320);
  }, [SCREEN_W, SCREEN_H]);

  const finish = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, "true");
    router.replace("/");
  };

  const goNext = () => {
    if (index >= SLIDES.length - 1) {
      finish();
      return;
    }
    const next = index + 1;
    listRef.current?.scrollToIndex({ index: next, animated: true });
    setIndex(next);
  };

  const onScrollEnd = (e) => {
    const x = e.nativeEvent.contentOffset.x;
    const i = Math.round(x / SCREEN_W);
    if (i >= 0 && i < SLIDES.length && i !== index) setIndex(i);
  };

  const renderSlide = ({ item, index: i }) => {
    const isActive = index === i;
    return (
      <View style={[styles.slide, { width: SCREEN_W, height: SCREEN_H }]}>
        <SafeAreaView
          style={[
            styles.safe,
            {
              paddingTop: Math.max(insets.top, 8),
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
          edges={["left", "right"]}
        >
          <View style={styles.topBar}>
            <Text style={styles.brandTiny}>HOUSE OF CHILLY</Text>
            <TouchableOpacity
              onPress={finish}
              hitSlop={14}
              accessibilityRole="button"
              accessibilityLabel="Skip onboarding"
            >
              <Text style={styles.skip}>Skip</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.mid}>
            <Image source={logo} style={styles.logo} resizeMode="contain" />
            <RisingRotatingGallery size={gallerySize} active={isActive} />
            <Text style={styles.title} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.subtitle} numberOfLines={3}>
              {item.subtitle}
            </Text>
          </View>

          <View style={styles.footer}>
            <View style={styles.dots}>
              {SLIDES.map((s, di) => (
                <View
                  key={s.id}
                  style={[styles.dot, di === index && styles.dotActive]}
                />
              ))}
            </View>

            <TouchableOpacity
              style={styles.cta}
              onPress={goNext}
              activeOpacity={0.9}
            >
              <Text style={styles.ctaText}>
                {index === SLIDES.length - 1 ? "Get started" : "Next"}
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar
        barStyle="light-content"
        translucent={Platform.OS === "android"}
        backgroundColor="transparent"
      />
      <ImageBackground source={bgHome} style={styles.bg} resizeMode="cover">
        <View style={styles.dim} />
        <FlatList
          ref={listRef}
          data={SLIDES}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          renderItem={renderSlide}
          style={styles.list}
          getItemLayout={(_, i) => ({
            length: SCREEN_W,
            offset: SCREEN_W * i,
            index: i,
          })}
          initialNumToRender={3}
          windowSize={3}
        />
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a0a" },
  bg: { flex: 1 },
  dim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.62)",
  },
  list: { flex: 1 },
  slide: { flex: 1 },
  safe: {
    flex: 1,
    paddingHorizontal: 22,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 40,
  },
  brandTiny: {
    fontFamily: Fonts.Poppins.Medium,
    color: "rgba(255,255,255,0.75)",
    fontSize: 11,
    letterSpacing: 1.6,
  },
  skip: {
    fontFamily: Fonts.Poppins.Medium,
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  mid: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
  },
  logo: {
    width: 72,
    height: 78,
    marginBottom: 6,
  },
  galleryWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 10,
  },
  orbit: {
    position: "absolute",
  },
  orbitItem: {
    position: "absolute",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.35)",
    backgroundColor: "#1a1a1a",
  },
  orbitImg: { width: "100%", height: "100%" },
  centerCard: {
    borderRadius: 22,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.45)",
    backgroundColor: "#111",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.35,
        shadowRadius: 16,
      },
      android: { elevation: 10 },
    }),
  },
  centerImg: { width: "100%", height: "100%" },
  title: {
    fontFamily: Fonts.Shrikhand,
    fontSize: 28,
    color: "#FFFFFF",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  subtitle: {
    fontFamily: Fonts.Poppins.Regular,
    fontSize: 14,
    color: "rgba(255,255,255,0.88)",
    textAlign: "center",
    lineHeight: 21,
    paddingHorizontal: 12,
    maxWidth: 360,
  },
  footer: {
    paddingTop: 8,
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.35)",
  },
  dotActive: {
    backgroundColor: "#CF2526",
    width: 22,
  },
  cta: {
    backgroundColor: "#D42129",
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    minHeight: 52,
    justifyContent: "center",
  },
  ctaText: {
    fontFamily: Fonts.Poppins.Medium,
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
});
