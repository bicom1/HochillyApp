import React, { useEffect, useRef, useMemo, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Dimensions,
} from "react-native";
import { Fonts } from "../../constants/Typography";

const { width: SCREEN_W } = Dimensions.get("window");

/**
 * Horizontal category pills with continuous right-to-left auto scroll.
 * Auto-scroll pauses while the user is interacting so taps register reliably.
 */
export default function SlidingCategoryTabs({
  categories,
  selectedCategory,
  onSelectCategory,
  pillStyle = "home",
}) {
  const listRef = useRef(null);
  const scrollOffset = useRef(0);
  const contentWidth = useRef(0);
  const pausedRef = useRef(false);
  const resumeTimerRef = useRef(null);

  const loopData = useMemo(() => [...categories, ...categories], [categories]);

  const pauseAutoScroll = useCallback(() => {
    pausedRef.current = true;
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      pausedRef.current = false;
    }, 4000);
  }, []);

  useEffect(() => {
    const tick = setInterval(() => {
      if (pausedRef.current) return;
      if (!listRef.current || contentWidth.current <= SCREEN_W) return;
      scrollOffset.current += 1.2;
      const half = contentWidth.current / 2;
      if (scrollOffset.current >= half) {
        scrollOffset.current = 0;
      }
      listRef.current.scrollToOffset({ offset: scrollOffset.current, animated: false });
    }, 28);
    return () => {
      clearInterval(tick);
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, [categories]);

  const isHome = pillStyle === "home";

  const renderPill = ({ item }) => {
    const selected = selectedCategory === item.id;
    return (
      <TouchableOpacity
        onPress={() => {
          pauseAutoScroll();
          onSelectCategory(item.id);
        }}
        activeOpacity={0.85}
        delayPressIn={0}
        className={
          isHome
            ? `px-7 py-3.5 rounded-full items-center justify-center ${
                selected ? "bg-red-600" : "bg-white border-2 border-gray-200"
              }`
            : `px-5 py-2.5 mx-2 rounded-full min-w-[90px] items-center justify-center ${
                selected ? "bg-red-600" : "bg-white border border-gray-200"
              }`
        }
        style={isHome ? { marginRight: 12, minWidth: 118 } : undefined}
      >
        <Text
          className={`font-bold ${isHome ? "text-[12px]" : "text-[13px]"} ${
            selected ? "text-white" : "text-gray-700"
          }`}
          style={{ fontFamily: Fonts.Poppins.Medium }}
          numberOfLines={1}
        >
          {item.name}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View className="mb-7">
      <FlatList
        ref={listRef}
        data={loopData}
        renderItem={renderPill}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        horizontal
        nestedScrollEnabled
        scrollEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={(w) => {
          contentWidth.current = w;
        }}
        onScrollBeginDrag={pauseAutoScroll}
        onTouchStart={pauseAutoScroll}
        contentContainerStyle={{
          paddingHorizontal: isHome ? 24 : 16,
          paddingBottom: 5,
        }}
      />
    </View>
  );
}
