import {
  View,
  Text,
  Image,
  Platform,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  ImageBackground,
  Dimensions,
  TextInput,
  FlatList,
} from "react-native";
import { useRouter, useSegments } from "expo-router";
import React, { useCallback, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Animatable from "react-native-animatable";
import { useFocusEffect } from "@react-navigation/native";
import home1 from "../../assets/images/home1.png";
import logo from "../../assets/images/logo.png";
import locationicon from "../../assets/images/locationicon.png";
import deliveryicon from "../../assets/images/deliveryicon.png";
import { Fonts } from "../../constants/Typography";
import LocationBar from "../../components/common/LocationBar";
import { useLocation } from "../../store/locationContext";
import { useMenu } from "../../store/menuContext";
import SlidingCategoryTabs from "../../components/menu/SlidingCategoryTabs";
import WhatsNewBanner from "../../components/home/WhatsNewBanner";
import Ionicons from "@expo/vector-icons/Ionicons";
import { resolveItemImage } from "../../utils/menuImageResolver";
import { itemMatchesSearch } from "../../utils/menuSearch";

const getMenuCardImage = (item) => {
  if (item?.image) {
    if (item.image.uri) return item.image;
    return item.image;
  }
  return resolveItemImage(item) || logo;
};

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

export default function Home() {
  const router = useRouter();
  const segments = useSegments();
  const isHomeTab = segments[segments.length - 1] === "delivery";
  const { orderType, setOrderType } = useLocation();
  const {
    items: menuItemsData,
    categories,
    loading,
    refreshMenu,
  } = useMenu();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchVisible, setIsSearchVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshMenu(true);
    }, [refreshMenu])
  );

  // Filter items by category and/or search query
  const getFilteredItems = () => {
    let items = menuItemsData;

    if (searchQuery.trim()) {
      return items.filter((item) =>
        itemMatchesSearch(item, searchQuery, categories)
      );
    }

    if (selectedCategory === "featured") {
      items = items.filter(
        (item) => !item.category || !knownCategoryIds.has(item.category)
      );
    } else if (selectedCategory !== "all") {
      items = items.filter((item) => item.category === selectedCategory);
    }

    return items;
  };

  const knownCategoryIds = new Set(
    categories.filter((cat) => cat.id !== "all").map((cat) => cat.id)
  );

  // Ordered category sections for "All" view (4 items preview per section)
  const getOrderedCategorySections = () => {
    const categoriesWithItems = categories.filter((cat) => cat.id !== "all");
    const sections = [];

    categoriesWithItems.forEach((category) => {
      let itemsInCategory = menuItemsData.filter(
        (item) => item.category === category.id
      );

      if (searchQuery.trim()) {
        itemsInCategory = itemsInCategory.filter((item) =>
          itemMatchesSearch(item, searchQuery, categories)
        );
      }

      if (itemsInCategory.length > 0) {
        sections.push({
          id: category.id,
          name: category.name,
          items: itemsInCategory,
        });
      }
    });

    let uncategorized = menuItemsData.filter(
      (item) => !item.category || !knownCategoryIds.has(item.category)
    );

    if (searchQuery.trim()) {
      uncategorized = uncategorized.filter((item) =>
        itemMatchesSearch(item, searchQuery, categories)
      );
    }

    if (uncategorized.length > 0) {
      sections.push({
        id: "featured",
        name: "Featured",
        items: uncategorized,
      });
    }

    return sections;
  };

  const handleCategoryChange = (categoryId) => {
    setSelectedCategory(categoryId);
  };

  const openMenuItem = useCallback(
    (item) => {
      router.push(`/menu/${item.id}`);
    },
    [router]
  );

  const handleSearchToggle = () => {
    setIsSearchVisible(!isSearchVisible);
    if (isSearchVisible) {
      setSearchQuery('');
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
  };

  // Render menu item card with professional styling
  const renderMenuItem = (item, index, cardWidth) => (
    <View
      key={`${item.id}-${item.dateModified || item.price}`}
      style={{ width: cardWidth, marginBottom: 20 }}
    >
      <TouchableOpacity
        onPress={() => openMenuItem(item)}
        activeOpacity={0.95}
        delayPressIn={0}
        className="bg-white rounded-2xl overflow-hidden"
        style={{
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 8,
          elevation: 5,
        }}
      >
        <View className="p-4">
          {/* Item Name */}
          <Text
            style={{
              fontFamily: Fonts.Poppins.SemiBold,
              fontWeight: '600',
              fontSize: 14,
              lineHeight: 19,
              color: '#1F2937',
              textAlign: 'center',
              marginBottom: 8,
              minHeight: 38,
            }}
            numberOfLines={2}
          >
            {item.name}
          </Text>

          {/* Price */}
          <View className="mb-3 items-center">
            <View className="bg-[#D421291A] rounded-full px-4 py-1">
              <Text
                className="text-center text-[14px] font-semibold text-[#D42129]"
                style={{ fontFamily: Fonts.Poppins.SemiBold }}
              >
                Rs. {Number(item.price || 0).toFixed(0)}
              </Text>
            </View>
          </View>

          {/* Image */}
          <View 
            className="items-center justify-center mb-4"
            style={{
              width: '100%',
              height: cardWidth * 0.75,
            }}
          >
            <Image
              source={getMenuCardImage(item)}
              style={{ 
                width: '92%', 
                height: '92%',
              }}
              resizeMode="contain"
            />
          </View>

          {/* Order Button */}
          <TouchableOpacity
            className="bg-red-600 py-3 rounded-full"
            onPress={() => openMenuItem(item)}
            activeOpacity={0.85}
            delayPressIn={0}
            style={{
              shadowColor: '#D42129',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.35,
              shadowRadius: 6,
              elevation: 6,
            }}
          >
            <Text
              className="text-white font-bold text-sm text-center uppercase"
              style={{ 
                fontFamily: Fonts.Poppins.Bold,
                letterSpacing: 0.8,
              }}
            >
              ORDER NOW
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </View>
  );

  // Flat grid shown while searching across all menu items
  const renderSearchResultsView = () => {
    const cardWidth = (screenWidth - 56) / 2;
    const filteredItems = getFilteredItems();

    return (
      <View key={`search-${searchQuery}`} className="px-6 mb-6">
        <View className="flex-row flex-wrap justify-between">
          {filteredItems.map((item, index) =>
            renderMenuItem(item, index, cardWidth)
          )}
        </View>

        {filteredItems.length === 0 && (
          <View className="py-16 items-center">
            <Text
              className="text-gray-400 text-base text-center"
              style={{ fontFamily: Fonts.Poppins.Medium }}
            >
              No items found matching your search
            </Text>
          </View>
        )}
      </View>
    );
  };

  // Render menu grid for specific category
  const renderCategoryMenuGrid = () => {
    const cardWidth = (screenWidth - 56) / 2;
    const filteredItems = getFilteredItems();

    return (
      <View key={`category-${selectedCategory}`} className="px-6 mb-6">
        <View className="flex-row flex-wrap justify-between">
          {filteredItems.map((item, index) => 
            renderMenuItem(item, index, cardWidth)
          )}
        </View>

        {filteredItems.length === 0 && (
          <View className="py-16 items-center">
            <Text
              className="text-gray-400 text-base text-center"
              style={{ fontFamily: Fonts.Poppins.Medium }}
            >
              {searchQuery ? 'No items found matching your search' : 'No items in this category'}
            </Text>
          </View>
        )}
      </View>
    );
  };

  // Render all categories with 2×2 preview (4 items) + See all expand
  const renderAllCategoriesView = () => {
    const cardWidth = (screenWidth - 56) / 2;
    const sections = getOrderedCategorySections();

    if (sections.length === 0) {
      return (
        <View className="py-16 items-center px-6">
          <Text
            className="text-gray-400 text-base text-center"
            style={{ fontFamily: Fonts.Poppins.Medium }}
          >
            {searchQuery
              ? "No items found matching your search"
              : "No items available"}
          </Text>
        </View>
      );
    }

    return (
      <View className="mb-6">
        {sections.map((section) => {
          const displayItems = section.items.slice(0, 4);
          const hasMore = section.items.length > 4;

          return (
            <View key={section.id} className="mb-10">
              <View className="px-6 mb-4">
                <View className="flex-row items-end justify-between">
                  <TouchableOpacity
                    className="flex-1 pr-3"
                    onPress={() => handleCategoryChange(section.id)}
                    activeOpacity={0.7}
                    delayPressIn={0}
                  >
                    <Text
                      className="text-xl font-bold italic"
                      style={{
                        fontFamily: Fonts.Shrikhand,
                        color: "#1F2937",
                      }}
                    >
                      {section.name}
                    </Text>
                    <View className="mt-2 w-16 h-[3px] bg-[#D42129] rounded-full" />
                  </TouchableOpacity>
                  {hasMore && (
                    <TouchableOpacity
                      onPress={() => handleCategoryChange(section.id)}
                      className="flex-row items-center px-3 py-1.5 rounded-full bg-[#FEE2E2]"
                      activeOpacity={0.8}
                      delayPressIn={0}
                    >
                      <Text
                        className="text-[#CF2526] font-semibold text-sm mr-1"
                        style={{ fontFamily: Fonts.Poppins.SemiBold }}
                      >
                        {`See all (${section.items.length})`}
                      </Text>
                      <Ionicons
                        name="chevron-forward"
                        size={16}
                        color="#CF2526"
                      />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <View className="px-6 flex-row flex-wrap justify-between">
                {displayItems.map((item, index) =>
                  renderMenuItem(item, index, cardWidth)
                )}
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <View className="flex-1 bg-[#F5F5F5]">
      {/* Header with Background - Dynamic height based on search visibility */}
      <ImageBackground
        source={home1}
        className="w-full"
        resizeMode="cover"
        style={{
          height: isSearchVisible ? screenHeight * 0.32 : screenHeight * 0.35,
        }}
      >
        {/* Overlay */}
        <View 
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.18)',
          }} 
        />
        
        <SafeAreaView edges={['top']} style={{ flex: 1 }}>
          <View style={{ flex: 1 }}>
            
            {/* Top Navigation Bar */}
            <View className="flex-row items-center justify-between px-5 py-3 mb-2">
              {/* Location */}
              <View className="flex-1">
                <LocationBar variant="dark" />
              </View>

              {/* Logo - Centered */}
              <View className="items-center justify-center">
                <Image
                  source={logo}
                  className="w-[78px] h-[88px]"
                  resizeMode="contain"
                />
              </View>

              {/* Search Icon */}
              <View className="flex-1 items-end">
                <TouchableOpacity 
                  onPress={handleSearchToggle}
                  className="bg-white rounded-full"
                  style={{
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.25,
                    shadowRadius: 8,
                    elevation: 8,
                    width: 46,
                    height: 46,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                  activeOpacity={0.75}
                >
                  <View style={{ position: 'relative', width: 20, height: 20 }}>
                    <View
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: 7,
                        borderWidth: 2.5,
                        borderColor: '#1F2937',
                        position: 'absolute',
                        top: 0,
                        left: 0,
                      }}
                    />
                    <View
                      style={{
                        width: 8,
                        height: 2.5,
                        backgroundColor: '#1F2937',
                        position: 'absolute',
                        bottom: 2,
                        right: 0,
                        transform: [{ rotate: '45deg' }],
                        borderRadius: 2,
                      }}
                    />
                  </View>
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Bar - Animated with smooth transitions */}
            {isSearchVisible && (
              <Animatable.View 
                animation="fadeInDown"
                duration={450}
                className="px-6 mt-1"
              >
                <View 
                  className="bg-white rounded-xl flex-row items-center px-4 py-3.5"
                  style={{
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 3 },
                    shadowOpacity: 0.18,
                    shadowRadius: 6,
                    elevation: 6,
                  }}
                >
                  <View style={{ position: 'relative', width: 18, height: 18, marginRight: 12 }}>
                    <View
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 6,
                        borderWidth: 2,
                        borderColor: '#9CA3AF',
                        position: 'absolute',
                        top: 0,
                        left: 0,
                      }}
                    />
                    <View
                      style={{
                        width: 6,
                        height: 2,
                        backgroundColor: '#9CA3AF',
                        position: 'absolute',
                        bottom: 1,
                        right: 0,
                        transform: [{ rotate: '45deg' }],
                        borderRadius: 1,
                      }}
                    />
                  </View>

                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Search menu or category..."
                    placeholderTextColor="#9CA3AF"
                    className="flex-1 text-gray-900"
                    style={{
                      fontFamily: Fonts.Poppins.Regular,
                      fontSize: 14,
                    }}
                    autoFocus
                  />

                  {searchQuery.length > 0 && (
                    <TouchableOpacity
                      onPress={handleClearSearch}
                      className="ml-2 bg-gray-200 rounded-full w-7 h-7 items-center justify-center"
                      activeOpacity={0.7}
                    >
                      <Text className="text-gray-600 font-bold text-sm">✕</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </Animatable.View>
            )}

            {/* Spacer to push buttons to center/bottom */}
            <View style={{ flex: 1 }} />

            {/* Order Type Buttons - CENTERED when search is hidden, hidden when search is visible */}
            {!isSearchVisible && (
              <Animatable.View 
                animation="fadeIn"
                duration={400}
                className="items-center justify-center px-6"
                style={{ paddingBottom: 70 }}
              >
                <View className="flex-row justify-center" style={{ gap: 18 }}>
                  {/* Pick Up Button */}
                  <TouchableOpacity
                    onPress={() => setOrderType("pickup")}
                    className={`flex-row items-center justify-center py-3.5 px-8 rounded-full ${
                      orderType === 'pickup' 
                        ? 'bg-white border-2 border-gray-50' 
                        : 'bg-white/30'
                    }`}
                    style={{
                      shadowColor: orderType === 'pickup' ? '#D42129' : '#000',
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: orderType === 'pickup' ? 0.3 : 0.2,
                      shadowRadius: 6,
                      elevation: orderType === 'pickup' ? 7 : 4,
                      minWidth: 150,
                    }}
                    activeOpacity={0.85}
                  >
                    <Image
                      source={locationicon}
                      className="w-5 h-5"
                      resizeMode="contain"
                      style={{ marginRight: 8 }}
                    />
                    <Text
                      className={`font-bold text-[15px] ${
                        orderType === 'pickup' ? 'text-red-600' : 'text-white'
                      }`}
                      style={{ fontFamily: Fonts.Urbanist.Bold }}
                    >
                      Take Away
                    </Text>
                  </TouchableOpacity>

                  {/* Delivery Button */}
                  <TouchableOpacity
                    onPress={() => {
                      setOrderType("delivery");
                      router.push("/delivery");
                    }}
                    className={`flex-row items-center justify-center py-3.5 px-8 rounded-full ${
                      orderType === 'delivery'
                        ? 'bg-white border-2 border-gray-50'
                        : 'bg-white/30'
                    }`}
                    style={{
                      shadowColor: orderType === 'delivery' ? '#D42129' : '#000',
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: orderType === 'delivery' ? 0.3 : 0.2,
                      shadowRadius: 6,
                      elevation: orderType === 'delivery' ? 7 : 4,
                      minWidth: 150,
                    }}
                    activeOpacity={0.85}
                  >
                    <Image
                      source={deliveryicon}
                      className="w-5 h-5"
                      resizeMode="contain"
                      style={{ marginRight: 8 }}
                    />
                    <Text
                      className={`font-bold text-[15px] ${
                        orderType === 'delivery' ? 'text-red-600' : 'text-white'
                      }`}
                      style={{ fontFamily: Fonts.Urbanist.Bold }}
                    >
                      Delivery
                    </Text>
                  </TouchableOpacity>
                </View>
              </Animatable.View>
            )}
          </View>
        </SafeAreaView>
      </ImageBackground>

      {/* Main Content - Professional Overlapping Section */}
      <View style={{ flex: 1, marginTop: -30 }}>
        <ScrollView 
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            Platform.OS === "android" && { paddingBottom: 80 },
            Platform.OS === "ios" && { paddingBottom: 40 },
          ]}
        >
          {/* White Rounded Container */}
          <View 
            style={{
              backgroundColor: '#F5F5F5',
              borderTopLeftRadius: 36,
              borderTopRightRadius: 36,
              paddingTop: 36,
              minHeight: screenHeight * 0.65,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: -5 },
              shadowOpacity: 0.15,
              shadowRadius: 10,
              elevation: 10,
            }}
          >
            {/* What's New — promo carousel (Home tab only, not Menu tab) */}
            {isHomeTab && (
              <View className="px-6 mb-8">
                <WhatsNewBanner showTitle />
              </View>
            )}

            {/* Explore Menu Header */}
            <View className="px-6 mb-7">
              <Text
                className="text-2xl font-bold italic"
                style={{ fontFamily: Fonts.Shrikhand, color: "#1F2937" }}
              >
                Explore Menu
              </Text>
              <View className="mt-2 w-24 h-[3.5px] bg-[#D42129] rounded-full" />
            </View>
            
            <SlidingCategoryTabs
              categories={categories}
              selectedCategory={selectedCategory}
              onSelectCategory={handleCategoryChange}
              pillStyle="home"
            />

            {searchQuery.trim() && (
              <Animatable.View 
                animation="fadeIn"
                className="px-6 mb-5"
              >
                <Text
                  className="text-gray-600 text-sm"
                  style={{ fontFamily: Fonts.Poppins.Medium }}
                >
                  {getFilteredItems().length} result{getFilteredItems().length !== 1 ? 's' : ''} found for "{searchQuery}"
                </Text>
              </Animatable.View>
            )}

            {searchQuery.trim() ? (
              renderSearchResultsView()
            ) : selectedCategory === "all" ? (
              renderAllCategoriesView()
            ) : (
              renderCategoryMenuGrid()
            )}

            <View className="h-[70px]" />
          </View>
        </ScrollView>
      </View>

      {loading && menuItemsData.length === 0 && (
        <View className="absolute inset-0 bg-white/95 items-center justify-center">
          <ActivityIndicator size="large" color="#D42129" />
          <Text 
            className="mt-5 text-gray-700 text-base"
            style={{ fontFamily: Fonts.Poppins.SemiBold }}
          >
            Loading menu...
          </Text>
        </View>
      )}
    </View>
  );
}