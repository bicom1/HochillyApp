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
import React, { useState, useEffect } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../../config/firebaseConfig";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useCart } from "../../store/cartContext";
import { menuItems } from "../../config/menuItems";
import { Fonts } from "../../constants/Typography";
import CartComponent from "../../components/restaurant/CartComponent";
import AddedToCartModal from "../../components/restaurant/AddedToCartModal";
import { imageMap } from "../../utils/imageMap"; 
import * as Animatable from "react-native-animatable";
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get("window");

const sideItems = [
  { id: 1, name: "Soft Drinks", image: require("../../assets/images/pepsi1.png"), price: 50 },
  { id: 2, name: "Blue Lagoon", image: require("../../assets/images/pepsi2.png"), price: 60 },
  { id: 3, name: "Orange Blast", image: require("../../assets/images/pepsi3.png"), price: 55 },
  { id: 4, name: "Berry Punch", image: require("../../assets/images/pepsi4.png"), price: 65 },
];

export default function MenuDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const [menuItem, setMenuItem] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [cartVisible, setCartVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedSides, setSelectedSides] = useState([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [addedSheet, setAddedSheet] = useState({ visible: false, name: "", qty: 1, total: 0 });
  const scrollRef = React.useRef(null);
  const sidesRef = React.useRef(null);

  const { addToCart, getCartItemCount, isItemInCart, getItemQuantity } = useCart();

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

  useEffect(() => {
    loadMenuItem();
  }, [id]);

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

  const loadMenuItem = async () => {
    try {
      setLoading(true);

      let foundItem = null;
      
      // First try to fetch from Firestore using the ID as the document ID
      try {
        const { doc, getDoc } = await import("firebase/firestore");
        const docRef = doc(db, "menu", id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();
          foundItem = {
            id: docSnap.id,
            ...data,
            image: data.imageAsset
              ? imageMap[data.imageAsset] || null
              : data.image || null,
            images: data.images || (data.image ? [data.image] : []), 
          };
        }
      } catch (err) {
        console.log("Firestore fetch error, trying local:", err);
      }

      // Fallback to local config if not found in Firestore
      if (!foundItem) {
        foundItem = menuItems.find(
          (item) => String(item.id) === String(id)
        );
      }

      if (!foundItem) {
        Alert.alert("Error", "Menu item not found", [
          { text: "OK", onPress: () => router.back() },
        ]);
        return;
      }

      // Ensure images array exists
      if (!foundItem.images && foundItem.image) {
        foundItem.images = [foundItem.image];
      }

      setMenuItem(foundItem);
    } catch (error) {
      console.error("Menu load error:", error);
      Alert.alert("Error", "Failed to load menu item");
    } finally {
      setLoading(false);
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
      {
        ...sideItem,
        type: "side",
        quantity: 1,
        totalPrice: sideItem.price,
      },
      menuItem?.id
    );
    showAddedSheet(sideItem.name, 1, sideItem.price);
  };

  const handleAddToCart = () => {
    if (!menuItem) return;

    addToCart(
      {
        ...menuItem,
        menuItemId: menuItem.id,
        imageAssetName:
          typeof menuItem.imageAsset === "string" ? menuItem.imageAsset : undefined,
        type: "menu",
        quantity,
        totalPrice: menuItem.price * quantity,
      },
      menuItem.id
    );

    let sidesTotal = 0;
    selectedSides.forEach((sideItem) => {
      addToCart(
        {
          ...sideItem,
          type: "side",
          quantity: 1,
          totalPrice: sideItem.price,
        },
        menuItem.id
      );
      sidesTotal += sideItem.price;
    });

    const lineTotal = menuItem.price * quantity + sidesTotal;
    const label =
      selectedSides.length > 0
        ? `${menuItem.name} + ${selectedSides.length} side(s)`
        : menuItem.name;
    setSelectedSides([]);
    showAddedSheet(label, quantity, lineTotal);
  };

  const handleOrderNow = () => {
    if (!menuItem) return;
    
    // Add main menu item
    addToCart(
      {
        ...menuItem,
        menuItemId: menuItem.id,
        imageAssetName:
          typeof menuItem.imageAsset === "string" ? menuItem.imageAsset : undefined,
        type: "menu",
        quantity,
        totalPrice: menuItem.price * quantity,
      },
      menuItem.id
    );

    // Add selected sides
    selectedSides.forEach((sideItem) => {
      addToCart(
        {
          ...sideItem,
          type: 'side',
          quantity: 1,
          totalPrice: sideItem.price,
        },
        menuItem.id
      );
    });

    setTimeout(() => {
      router.push("/(tabs)/checkout");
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
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3">
        <TouchableOpacity
          onPress={() => router.back()}
          className="bg-white rounded-full p-2 shadow-md"
        >
          <Ionicons name="chevron-back" size={22} color="#000" />
        </TouchableOpacity>

        <View className="items-center my-1">
          <Text
            className="text-[16px] text-center"
            style={{
              fontFamily: "Shrikhand",
              fontStyle: "italic",
              fontWeight: "800",
              lineHeight: 30,
              letterSpacing: -0.5,
              includeFontPadding: false,
              textAlignVertical: "center",
            }}
          >
            Overview
          </Text>

          {/* Underline */}
          <View className="w-16 h-[2px] bg-[#CF2526] mt-1" />
        </View>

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
      </View>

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
              Rs. {menuItem.price}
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

          {/* Choose Your Sides Section */}
          <View className="mb-6" ref={sidesRef} collapsable={false}>
            <Text className="text-2xl font-bold mb-4" style={{ fontFamily: "Shrikhand", fontStyle: "italic" }}>
              Choose Your Sides
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
              {sideItems.map((item) => {
                const isSelected = selectedSides.some(side => side.id === item.id);
                const cartQuantity = getItemQuantity(item.id, 'side');
                
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => toggleSideItem(item)}
                    onLongPress={() => handleAddSideToCart(item)}
                    className="mr-4"
                    style={{
                      width: 90,
                      height: 160,
                      borderRadius: 12,
                      backgroundColor: isSelected ? '#FEF3F2' : '#F5F5F5',
                      borderWidth: isSelected ? 2 : 0,
                      borderColor: '#D42129',
                      padding: 8,
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <View style={{ alignItems: 'center', flex: 1, justifyContent: 'center' }}>
                      <Image
                        source={item.image}
                        style={{ width: 80, height: 80, resizeMode: 'contain' }}
                      />
                      <Text 
                        className="text-xs font-semibold mt-2 text-center"
                        style={{ fontFamily: Fonts.Poppins.SemiBold }}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {item.name}
                      </Text>
                      <Text 
                        className="text-xs text-[#D42129] font-bold"
                        style={{ fontFamily: Fonts.Poppins.Bold }}
                      >
                        Rs. {item.price}
                      </Text>
                    </View>
                    
                    {isSelected && (
                      <View className="absolute top-2 right-2 bg-red-600 rounded-full" style={{ width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}>
                        <Ionicons name="checkmark" size={14} color="#fff" />
                      </View>
                    )}

                    {cartQuantity > 0 && (
                      <View className="absolute bottom-2 left-2 rounded-full px-2 py-1">
                        <Text className="text-white text-xs font-bold">
                          {/* {cartQuantity} in cart */}
                        </Text>
                      </View>
                    )}

                    <TouchableOpacity
                      onPress={() => handleAddSideToCart(item)}
                      className="bg-red-600 w-full py-1 rounded-lg mt-2"
                    >
                      <Text className="text-white text-xs text-center font-bold">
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