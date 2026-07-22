import {
  View,
  Text,
  Image,
  Platform,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
} from "react-native";
import React, { useState, useEffect, useCallback } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Animatable from "react-native-animatable";
import { useCart } from "../../store/cartContext";
import { useMenu } from "../../store/menuContext";
import { Fonts } from "../../constants/Typography";
import AddedToCartModal from "../../components/restaurant/AddedToCartModal";
import CartComponent from "../../components/restaurant/CartComponent";
import ScreenHeader from "../../components/common/ScreenHeader";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { buildCartItemPayload } from "../../utils/cartHelpers";
import { SIDE_ITEMS, sideCartId } from "../../config/sideItems";
import logo from "../../assets/images/logo.png";

const { width } = Dimensions.get("window");

const normalizeMenuItem = (item) => {
  if (!item) return null;
  if (!item.images?.length && item.image) {
    return { ...item, images: [item.image] };
  }
  return item;
};

export default function MenuDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const { addToCart, getCartItemCount, isItemInCart, getItemQuantity } = useCart();
  const { fetchItemById, getItemById, items: menuItems, getLivePrice } = useMenu();

  const [menuItem, setMenuItem] = useState(() =>
    normalizeMenuItem(getItemById(id))
  );
  const [quantity, setQuantity] = useState(1);
  const [cartVisible, setCartVisible] = useState(false);
  const [loading, setLoading] = useState(() => !getItemById(id));
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedSides, setSelectedSides] = useState([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [addedSheet, setAddedSheet] = useState({ visible: false, name: "", qty: 1, total: 0 });
  const scrollRef = React.useRef(null);
  const sidesRef = React.useRef(null);

  // Auto-scroll carousel for multiple images
  useEffect(() => {
    if (!menuItem || !menuItem.images || menuItem.images.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentImageIndex((prevIndex) => 
        prevIndex === menuItem.images.length - 1 ? 0 : prevIndex + 1
      );
    }, 3000);

    return () => clearInterval(interval);
  }, [menuItem]);

  const refreshInBackground = useCallback(async () => {
    if (!id) return;
    const fresh = await fetchItemById(id, { force: true });
    if (fresh) {
      setMenuItem(normalizeMenuItem(fresh));
    }
  }, [id, fetchItemById]);

  useEffect(() => {
    const cached = normalizeMenuItem(getItemById(id));
    if (cached) {
      setMenuItem(cached);
      setLoading(false);
      refreshInBackground();
      return;
    }

    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const foundItem = await fetchItemById(id, { force: true });
        if (cancelled) return;

        if (!foundItem) {
          Alert.alert("Error", "Menu item not found", [
            { text: "OK", onPress: () => router.back() },
          ]);
          return;
        }

        setMenuItem(normalizeMenuItem(foundItem));
      } catch (error) {
        if (!cancelled) {
          console.error("Menu load error:", error);
          Alert.alert("Error", "Failed to load menu item");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, getItemById, fetchItemById, refreshInBackground, router]);
  useEffect(() => {
    const live = getItemById(id);
    if (!live) return;
    setMenuItem((prev) => {
      if (!prev) return live;
      return {
        ...prev,
        name: live.name,
        price: live.price,
        image: live.image,
        images: live.images?.length ? live.images : prev.images,
        description: live.description ?? prev.description,
      };
    });
  }, [menuItems, id, getItemById]);

  const displayPrice = menuItem
    ? getLivePrice(menuItem.id) || parseFloat(menuItem.price) || 0
    : 0;

  useFocusEffect(
    useCallback(() => {
      if (!id || loading) return;
      refreshInBackground();
    }, [id, loading, refreshInBackground])
  );

  useEffect(() => {
    if (menuItem) {
      checkIfFavorite();
    }
  }, [menuItem]);

  const checkIfFavorite = async () => {
    try {
      const favoritesJson = await AsyncStorage.getItem('favorites');
      const favorites = favoritesJson ? JSON.parse(favoritesJson) : [];
      const isFav = favorites.some(fav => String(fav.id) === String(menuItem.id));
      setIsFavorite(isFav);
    } catch (error) {
      console.error('Error checking favorite:', error);
    }
  };

  const toggleFavorite = async () => {
    try {
      const favoritesJson = await AsyncStorage.getItem('favorites');
      let favorites = favoritesJson ? JSON.parse(favoritesJson) : [];

      if (isFavorite) {
        // Remove from favorites
        favorites = favorites.filter(fav => String(fav.id) !== String(menuItem.id));
        await AsyncStorage.setItem('favorites', JSON.stringify(favorites));
        setIsFavorite(false);
        Alert.alert('Removed from Favorites', `${menuItem.name} has been removed from your favorites`);
      } else {
        // Add to favorites
        favorites.push({
          id: menuItem.id,
          name: menuItem.name,
          price: menuItem.price,
          image: menuItem.image,
          images: menuItem.images,
          description: menuItem.description,
        });
        await AsyncStorage.setItem('favorites', JSON.stringify(favorites));
        setIsFavorite(true);
        Alert.alert('Added to Favorites', `${menuItem.name} has been added to your favorites`);
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      Alert.alert('Error', 'Failed to update favorites');
    }
  };

  const increaseQuantity = () => setQuantity((prev) => prev + 1);
  const decreaseQuantity = () =>
    setQuantity((prev) => (prev > 1 ? prev - 1 : 1));

  const toggleSideItem = (sideItem) => {
    const isSelected = selectedSides.some(item => item.id === sideItem.id);
    
    if (isSelected) {
      // Remove from selected sides
      setSelectedSides((prev) => prev.filter((item) => item.id !== sideItem.id));
    } else {
      // Add to selected sides
      setSelectedSides((prev) => [...prev, sideItem]);
    }
  };

  const showAddedSheet = (name, qty, total) => {
    setAddedSheet({ visible: true, name, qty, total });
  };

  const handleAddSideToCart = (sideItem) => {
    addToCart(
      buildCartItemPayload(sideItem, {
        id: sideCartId(sideItem.id),
        sideItemId: sideItem.id,
        type: "side",
        quantity: 1,
        totalPrice: sideItem.price,
      })
    );
    showAddedSheet(sideItem.name, 1, sideItem.price);
  };

  const handleAddToCart = () => {
    if (!menuItem) return;

    addToCart(
      buildCartItemPayload(menuItem, {
        menuItemId: menuItem.id,
        type: "menu",
        quantity,
        price: displayPrice,
        totalPrice: displayPrice * quantity,
      })
    );

    let sidesTotal = 0;
    selectedSides.forEach((sideItem) => {
      addToCart(
        buildCartItemPayload(sideItem, {
          id: sideCartId(sideItem.id),
          sideItemId: sideItem.id,
          type: "side",
          quantity: 1,
          totalPrice: sideItem.price,
        })
      );
      sidesTotal += sideItem.price;
    });

    const lineTotal = displayPrice * quantity + sidesTotal;
    const label =
      selectedSides.length > 0
        ? `${menuItem.name} + ${selectedSides.length} side(s)`
        : menuItem.name;
    setSelectedSides([]);
    showAddedSheet(label, quantity, lineTotal);
  };

  const handleOrderNow = () => {
    if (!menuItem) return;

    addToCart(
      buildCartItemPayload(menuItem, {
        menuItemId: menuItem.id,
        type: "menu",
        quantity,
        price: displayPrice,
        totalPrice: displayPrice * quantity,
      })
    );

    selectedSides.forEach((sideItem) => {
      addToCart(
        buildCartItemPayload(sideItem, {
          id: sideCartId(sideItem.id),
          sideItemId: sideItem.id,
          type: "side",
          quantity: 1,
          totalPrice: sideItem.price,
        })
      );
    });

    setTimeout(() => {
      router.push("/checkout");
    }, 300);
  };

  const getImageSource = () => {
    if (!menuItem) return null;
    if (menuItem.images && menuItem.images.length > 0) {
      const currentImage = menuItem.images[currentImageIndex];
      return typeof currentImage === "string" 
        ? { uri: currentImage } 
        : currentImage;
    }
    if (menuItem.image) {
      return typeof menuItem.image === "string"
        ? { uri: menuItem.image }
        : menuItem.image;
    }
    return null;
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white">
        <Text style={{ fontFamily: Fonts.Poppins.Regular }}>Loading...</Text>
      </SafeAreaView>
    );
  }

  if (!menuItem) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white">
        <Text style={{ fontFamily: Fonts.Poppins.Regular }}>
          Item not found
        </Text>
      </SafeAreaView>
    );
  }

  const hasMultipleImages = menuItem.images && menuItem.images.length > 1;

  return (
    <SafeAreaView
      style={[
        { flex: 1, backgroundColor: "#fff" },
        Platform.OS === "android" && { paddingBottom: 55 },
      ]}
    >
      <ScreenHeader
        title="Overview"
        useShrikhand
        titleClassName="text-base font-bold text-gray-900"
        rightElement={
          <TouchableOpacity onPress={() => setCartVisible(true)}>
            <View className="relative bg-white rounded-full p-2 shadow-md">
              <Ionicons name="cart-outline" size={24} color="#000" />
              {getCartItemCount() > 0 && (
                <View className="absolute -top-2 -right-2 bg-red-600 w-5 h-5 rounded-full items-center justify-center">
                  <Text className="text-white text-[10px] font-bold">
                    {getCartItemCount()}
                  </Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        }
      />

      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false}>
        {/* Image Carousel */}
        <View
          style={{
            width,
            height: 350,
            backgroundColor: "#F5F5F5",
            borderRadius: 16,
            overflow: "hidden",
            justifyContent: "center",
            alignItems: "center",
            position: 'relative',
          }}
        >
          <Animatable.View
            key={currentImageIndex}
            animation="fadeIn"
            duration={600}
            style={{
              width: "100%",
              height: "100%",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Image
              source={getImageSource()}
              style={{
                width: "100%",
                height: "100%",
              }}
              resizeMode="contain"
            />
          </Animatable.View>

          {/* Favorite Button */}
          <TouchableOpacity
            onPress={toggleFavorite}
            style={{
              position: 'absolute',
              top: 16,
              right: 16,
              backgroundColor: '#fff',
              borderRadius: 50,
              width: 44,
              height: 44,
              justifyContent: 'center',
              alignItems: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.2,
              shadowRadius: 4,
              elevation: 5,
            }}
          >
            <Ionicons 
              name={isFavorite ? "heart" : "heart-outline"} 
              size={24} 
              color={isFavorite ? "#D42129" : "#666"} 
            />
          </TouchableOpacity>

          {hasMultipleImages && (
            <View
              style={{
                position: "absolute",
                bottom: 14,
                left: 0,
                right: 0,
                flexDirection: "row",
                justifyContent: "center",
                alignItems: "center",
                gap: 6,
              }}
            >
              {menuItem.images.map((_, index) => {
                const active = index === currentImageIndex;

                return (
                  <TouchableOpacity
                    key={index}
                    onPress={() => setCurrentImageIndex(index)}
                    style={{
                      height: 8,
                      width: active ? 24 : 8,
                      borderRadius: 10,
                      backgroundColor: active ? "#D42129" : "#bbb",
                      opacity: active ? 1 : 0.6,
                    }}
                  />
                );
              })}
            </View>
          )}
        </View>

        <View 
          style={{
            backgroundColor: "#fff",
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            paddingTop: 20,
          }}
          className="px-4 py-6"
        >
          {/* Title + Price */}
          <View className="flex-row justify-between items-start mb-2 ">
            <Text
              className="text-2xl font-bold flex-1 pr-2"
              style={{ fontFamily: Fonts.Urbanist.Medium }}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {menuItem.name}
            </Text>
            <Text
              className="text-[14px] font-semibold text-[#D42129] bg-[#D421291A] rounded-full px-3 py-[4px]"
              style={{ fontFamily: Fonts.Poppins.SemiBold }}
            >
              Rs. {displayPrice.toFixed(0)}
            </Text>
          </View>

          {menuItem.description && (
            <Text
              className="text-[#666666] mb-6 text-[14px] leading-[14px] tracking-[-0.30px]"
              style={{ fontFamily: Fonts.Poppins.Regular }}
            >
              {menuItem.description}
            </Text>
          )}

          {/* Drinks & add-ons */}
          <View className="mb-6" ref={sidesRef} collapsable={false}>
            <View className="flex-row justify-between items-center mb-4">
              <View className="flex-1 pr-3">
                <Text
                  className="text-2xl font-bold"
                  style={{ fontFamily: "Shrikhand", fontStyle: "italic" }}
                >
                  Drinks & Add-ons
                </Text>
                <Text
                  className="text-xs text-gray-500 mt-1"
                  style={{ fontFamily: Fonts.Poppins.Regular }}
                >
                  Tap to select · Long press to add quickly
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => router.push("/(tabs)/home")}
                className="flex-row items-center px-3 py-1.5 rounded-full bg-[#FEE2E2]"
              >
                <Text className="text-[#CF2526] font-semibold text-sm mr-1">Menu</Text>
                <Ionicons name="chevron-forward" size={16} color="#CF2526" />
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row pb-1">
              {SIDE_ITEMS.map((item) => {
                const isSelected = selectedSides.some((side) => side.id === item.id);
                const cartQuantity = getItemQuantity(sideCartId(item.id), "side");

                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => toggleSideItem(item)}
                    onLongPress={() => handleAddSideToCart(item)}
                    className="mr-4"
                    style={{
                      width: 108,
                      minHeight: 178,
                      borderRadius: 16,
                      backgroundColor: isSelected ? "#FFF5F5" : "#FFFFFF",
                      borderWidth: isSelected ? 2 : 1,
                      borderColor: isSelected ? "#D42129" : "#E5E7EB",
                      padding: 10,
                      alignItems: "center",
                      shadowColor: "#000",
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.08,
                      shadowRadius: 6,
                      elevation: 3,
                    }}
                  >
                    <View
                      style={{
                        width: 84,
                        height: 84,
                        borderRadius: 12,
                        backgroundColor: "#F9FAFB",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                      }}
                    >
                      <Image
                        source={item.image}
                        style={{ width: 76, height: 76 }}
                        resizeMode="contain"
                      />
                    </View>
                    <Text
                      className="text-xs font-semibold mt-2 text-center"
                      style={{ fontFamily: Fonts.Poppins.SemiBold, color: "#1F2937" }}
                      numberOfLines={2}
                    >
                      {item.name}
                    </Text>
                    <Text
                      className="text-xs text-[#D42129] font-bold mt-1"
                      style={{ fontFamily: Fonts.Poppins.Bold }}
                    >
                      Rs. {item.price}
                    </Text>

                    {isSelected && (
                      <View
                        className="absolute top-2 right-2 bg-red-600 rounded-full"
                        style={{
                          width: 22,
                          height: 22,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Ionicons name="checkmark" size={14} color="#fff" />
                      </View>
                    )}

                    {cartQuantity > 0 && (
                      <View
                        className="absolute top-2 left-2 bg-[#D42129] rounded-full px-2 py-0.5"
                      >
                        <Text
                          className="text-white text-[10px] font-bold"
                          style={{ fontFamily: Fonts.Poppins.Bold }}
                        >
                          {cartQuantity}
                        </Text>
                      </View>
                    )}

                    <TouchableOpacity
                      onPress={() => handleAddSideToCart(item)}
                      className="bg-red-600 w-full py-1.5 rounded-lg mt-2"
                      activeOpacity={0.85}
                    >
                      <Text
                        className="text-white text-xs text-center font-bold"
                        style={{ fontFamily: Fonts.Poppins.Bold }}
                      >
                        Add
                      </Text>
                    </TouchableOpacity>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Quantity + Add to Cart */}
          <View className="flex-row items-center gap-3 mb-4">
            <View className="flex-row items-center gap-3 rounded-xl px-3 py-2 border border-red-600">
              <TouchableOpacity onPress={decreaseQuantity} className="bg-white w-8 h-8 rounded-full items-center justify-center border border-red-600">
                <Ionicons name="remove" size={18} />
              </TouchableOpacity>

              <Text className="text-lg font-bold w-8 text-center" style={{ fontFamily: Fonts.Urbanist.Medium }}>
                {quantity}
              </Text>

              <TouchableOpacity onPress={increaseQuantity} className="bg-white w-8 h-8 rounded-full items-center justify-center border border-red-600">
                <Ionicons name="add" size={18} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={handleAddToCart} className="bg-red-600 py-4 rounded-xl items-center flex-1">
              <Text className="text-white text-base font-bold" style={{ fontFamily: Fonts.Urbanist.Medium }}>
                Add To Cart
              </Text>
            </TouchableOpacity>
          </View>

        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      <AddedToCartModal
        visible={addedSheet.visible}
        onClose={() => setAddedSheet((s) => ({ ...s, visible: false }))}
        itemName={addedSheet.name}
        quantity={addedSheet.qty}
        lineTotal={addedSheet.total}
        showSidesOption
        onContinueShopping={() => {
          setAddedSheet((s) => ({ ...s, visible: false }));
          router.back();
        }}
        onBrowseSides={() => {
          setAddedSheet((s) => ({ ...s, visible: false }));
          sidesRef.current?.measureInWindow((_x, y) => {
            scrollRef.current?.scrollTo({
              y: Math.max(0, y - 120),
              animated: true,
            });
          });
        }}
        onViewAllMenu={() => {
          setAddedSheet((s) => ({ ...s, visible: false }));
          router.push("/(tabs)/home");
        }}
        onViewCart={() => {
          setAddedSheet((s) => ({ ...s, visible: false }));
          setCartVisible(true);
        }}
        onCheckout={() => {
          setAddedSheet((s) => ({ ...s, visible: false }));
          router.push("/checkout");
        }}
      />

      <CartComponent visible={cartVisible} onClose={() => setCartVisible(false)} />
    </SafeAreaView>
  );
}