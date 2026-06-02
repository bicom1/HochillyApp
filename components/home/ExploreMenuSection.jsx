import {
  View,
  Text,
  Image,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from "react-native";
import React, { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import * as Animatable from "react-native-animatable";
import { collection, getDocs, query } from "firebase/firestore";
import { db } from "../../config/firebaseConfig";
import { menuItems, categories } from "../../config/menuItems";
import { getImage } from "../../utils/imageMap";
import logo from "../../assets/images/logo.png";
import { Fonts } from "../../constants/Typography";
import { Dimensions } from "react-native";

const { width: screenWidth } = Dimensions.get("window");

export default function ExploreMenuSection({ searchQuery = "" }) {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [menuItemsData, setMenuItemsData] = useState(menuItems);
  const [loading, setLoading] = useState(false);
  const [animationKey, setAnimationKey] = useState(0);

  useEffect(() => {
    fetchMenuItems();
  }, []);

  const fetchMenuItems = async () => {
    try {
      setLoading(true);
      const menuQuery = query(collection(db, "menu"));
      const menuSnapshot = await getDocs(menuQuery);
      if (!menuSnapshot.empty) {
        const fetchedItems = [];
        menuSnapshot.forEach((docSnap) => {
          const data = docSnap.data();
          fetchedItems.push({
            id: docSnap.id,
            ...data,
            image: data.imageAsset ? getImage(data.imageAsset) : data.image || null,
          });
        });
        setMenuItemsData(fetchedItems.length > 0 ? fetchedItems : menuItems);
      }
    } catch {
      setMenuItemsData(menuItems);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredItems = () => {
    let items = menuItemsData;
    if (selectedCategory !== "all") {
      items = items.filter((item) => item.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          (item.description && item.description.toLowerCase().includes(q)) ||
          (item.category && item.category.toLowerCase().includes(q))
      );
    }
    return items;
  };

  const getGroupedItemsByCategory = () => {
    const grouped = {};
    categories
      .filter((cat) => cat.id !== "all")
      .forEach((category) => {
        let itemsInCategory = menuItemsData.filter((item) => item.category === category.id);
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          itemsInCategory = itemsInCategory.filter(
            (item) =>
              item.name.toLowerCase().includes(q) ||
              (item.description && item.description.toLowerCase().includes(q))
          );
        }
        if (itemsInCategory.length > 0) {
          grouped[category.id] = {
            name: category.name,
            items: itemsInCategory.slice(0, 4),
          };
        }
      });
    return grouped;
  };

  const handleCategoryChange = (categoryId) => {
    setSelectedCategory(categoryId);
    setAnimationKey((prev) => prev + 1);
  };

  const renderMenuItem = (item, index, cardWidth) => (
    <Animatable.View
      key={item.id}
      animation="fadeInUp"
      duration={500}
      delay={index * 80}
      style={{ width: cardWidth, marginBottom: 20 }}
    >
      <TouchableOpacity
        onPress={() => router.push(`/menu/${item.id}`)}
        activeOpacity={0.95}
        className="bg-white rounded-2xl overflow-hidden"
        style={{
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 8,
          elevation: 5,
        }}
      >
        <View className="p-4">
          <Text
            style={{
              fontFamily: Fonts.Poppins.Medium,
              fontWeight: "600",
              fontSize: 14,
              lineHeight: 19,
              color: "#1F2937",
              textAlign: "center",
              marginBottom: 8,
              minHeight: 38,
            }}
            numberOfLines={2}
          >
            {item.name}
          </Text>
          <View className="mb-3 items-center">
            <View className="bg-[#D421291A] rounded-full px-4 py-1">
              <Text className="text-center text-[14px] font-semibold text-[#D42129]">
                Rs. {item.price}
              </Text>
            </View>
          </View>
          <View
            className="items-center justify-center mb-4"
            style={{ width: "100%", height: cardWidth * 0.75 }}
          >
            <Image
              source={item.image || logo}
              style={{ width: "92%", height: "92%" }}
              resizeMode="contain"
            />
          </View>
          <TouchableOpacity
            className="bg-red-600 py-3 rounded-full"
            onPress={() => router.push(`/menu/${item.id}`)}
            activeOpacity={0.85}
          >
            <Text className="text-white font-bold text-sm text-center uppercase">
              ORDER NOW
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animatable.View>
  );

  const renderCategoryMenuGrid = () => {
    const cardWidth = (screenWidth - 56) / 2;
    const filteredItems = getFilteredItems();
    return (
      <Animatable.View
        key={`menu-grid-${animationKey}`}
        animation="fadeIn"
        duration={600}
        className="px-6 mb-6"
      >
        <View className="flex-row flex-wrap justify-between">
          {filteredItems.map((item, index) => renderMenuItem(item, index, cardWidth))}
        </View>
        {filteredItems.length === 0 && (
          <View className="py-16 items-center">
            <Text className="text-gray-400 text-base text-center">No items in this category</Text>
          </View>
        )}
      </Animatable.View>
    );
  };

  const renderAllCategoriesView = () => {
    const cardWidth = (screenWidth - 56) / 2;
    const groupedItems = getGroupedItemsByCategory();
    const categoryKeys = Object.keys(groupedItems);
    if (categoryKeys.length === 0) {
      return (
        <View className="py-16 items-center px-6">
          <Text className="text-gray-400 text-base text-center">No items available</Text>
        </View>
      );
    }
    return (
      <Animatable.View key={`all-categories-${animationKey}`} animation="fadeIn" duration={600} className="mb-6">
        {categoryKeys.map((categoryId, categoryIndex) => {
          const categoryData = groupedItems[categoryId];
          return (
            <View key={categoryId} className="mb-10">
              <Animatable.View
                animation="fadeIn"
                duration={500}
                delay={categoryIndex * 120}
                className="px-6"
              >
                <View className="flex-row flex-wrap justify-between">
                  {categoryData.items.map((item, index) =>
                    renderMenuItem(item, index, cardWidth)
                  )}
                </View>
              </Animatable.View>
            </View>
          );
        })}
      </Animatable.View>
    );
  };

  if (loading) {
    return (
      <View className="py-10 items-center">
        <ActivityIndicator size="large" color="#D42129" />
      </View>
    );
  }

  return (
    <>
      <View className="px-6 mb-7">
        <Text className="text-2xl font-bold italic" style={{ fontFamily: Fonts.Shrikhand, color: "#1F2937" }}>
          Explore Menu
        </Text>
        <View className="mt-2 w-24 h-[3.5px] bg-[#D42129] rounded-full" />
      </View>

      <View className="mb-7">
        <FlatList
          data={categories}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => handleCategoryChange(item.id)}
              className={`px-7 py-3.5 rounded-full items-center justify-center ${
                selectedCategory === item.id ? "bg-red-600" : "bg-white border-2 border-gray-200"
              }`}
              style={{ marginRight: 12, minWidth: 118 }}
            >
              <Text
                className={`font-bold text-[12px] ${
                  selectedCategory === item.id ? "text-white" : "text-gray-700"
                }`}
                numberOfLines={1}
              >
                {item.name}
              </Text>
            </TouchableOpacity>
          )}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 5 }}
        />
      </View>

      {selectedCategory === "all" ? renderAllCategoriesView() : renderCategoryMenuGrid()}
    </>
  );
}
