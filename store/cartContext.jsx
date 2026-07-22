// import React, { createContext, useContext, useState, useEffect } from 'react';
// import AsyncStorage from '@react-native-async-storage/async-storage';

// const CartContext = createContext();

// export const useCart = () => {
//   const context = useContext(CartContext);
//   if (!context) {
//     throw new Error('useCart must be used within a CartProvider');
//   }
//   return context;
// };

// export const CartProvider = ({ children }) => {
//   const [cart, setCart] = useState([]);
//   const [restaurantId, setRestaurantId] = useState(null);

//   // Load cart from AsyncStorage on mount
//   useEffect(() => {
//     loadCart();
//   }, []);

//   // Save cart to AsyncStorage whenever it changes
//   useEffect(() => {
//     saveCart();
//   }, [cart]);

//   const loadCart = async () => {
//     try {
//       const savedCart = await AsyncStorage.getItem('cart');
//       const savedRestaurantId = await AsyncStorage.getItem('restaurantId');
//       if (savedCart) {
//         setCart(JSON.parse(savedCart));
//       }
//       if (savedRestaurantId) {
//         setRestaurantId(savedRestaurantId);
//       }
//     } catch (error) {
//       console.error('Error loading cart:', error);
//     }
//   };

//   const saveCart = async () => {
//     try {
//       await AsyncStorage.setItem('cart', JSON.stringify(cart));
//       if (restaurantId) {
//         await AsyncStorage.setItem('restaurantId', restaurantId);
//       } else {
//         await AsyncStorage.removeItem('restaurantId');
//       }
//     } catch (error) {
//       console.error('Error saving cart:', error);
//     }
//   };

//   const addToCart = (item, newRestaurantId) => {
//     setCart((prevCart) => {
//       // If cart is empty or restaurant is different, clear cart and set new restaurant
//       if (prevCart.length === 0 || (prevCart[0]?.restaurantId && prevCart[0].restaurantId !== newRestaurantId)) {
//         setRestaurantId(newRestaurantId);
//         return [{
//           ...item,
//           restaurantId: newRestaurantId,
//           quantity: 1,
//         }];
//       }

//       // Set restaurant ID if not set
//       if (!restaurantId) {
//         setRestaurantId(newRestaurantId);
//       }

//       // Check if item already exists in cart
//       const existingItemIndex = prevCart.findIndex(
//         (cartItem) => cartItem.id === item.id
//       );

//       if (existingItemIndex >= 0) {
//         // Item exists, increase quantity
//         const updatedCart = [...prevCart];
//         updatedCart[existingItemIndex].quantity += 1;
//         return updatedCart;
//       } else {
//         // New item, add to cart
//         return [...prevCart, { ...item, restaurantId: newRestaurantId, quantity: 1 }];
//       }
//     });
//   };

//   const removeFromCart = (itemId) => {
//     setCart((prevCart) => {
//       const newCart = prevCart.filter((item) => item.id !== itemId);
//       // Clear restaurant ID if cart is empty
//       if (newCart.length === 0) {
//         setRestaurantId(null);
//       }
//       return newCart;
//     });
//   };

//   const updateQuantity = (itemId, quantity) => {
//     if (quantity <= 0) {
//       removeFromCart(itemId);
//       return;
//     }

//     setCart((prevCart) =>
//       prevCart.map((item) =>
//         item.id === itemId ? { ...item, quantity } : item
//       )
//     );
//   };

//   const clearCart = () => {
//     setCart([]);
//     setRestaurantId(null);
//   };

//   const getCartTotal = () => {
//     return cart.reduce((total, item) => total + item.price * item.quantity, 0);
//   };

//   const getCartItemCount = () => {
//     return cart.reduce((count, item) => count + item.quantity, 0);
//   };

//   const value = {
//     cart,
//     restaurantId,
//     addToCart,
//     removeFromCart,
//     updateQuantity,
//     clearCart,
//     getCartTotal,
//     getCartItemCount,
//   };

//   return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
// };

import React, { createContext, useContext, useState, useEffect, useRef, useMemo, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebaseConfig';
import { showToast } from '../utils/toastBridge';
import { normalizeCartItem } from '../utils/cartHelpers';
import { useMenu } from './menuContext';
import { RESTAURANT_ID } from '../constants/restaurant';
import {
  syncCartToDatabase,
  loadCartFromDatabase,
  clearCartFromDatabase,
} from '../utils/cartService';
import {
  loadLastPlacedOrder,
  saveLastPlacedOrder,
  clearLastPlacedOrder,
} from '../utils/lastOrderStorage';
import { orderItemsFromOrder } from '../utils/reorderHelpers';

const CartContext = createContext();

const pricesEqual = (a, b) =>
  Math.abs((parseFloat(a) || 0) - (parseFloat(b) || 0)) < 0.01;

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [restaurantId, setRestaurantId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastPlacedOrder, setLastPlacedOrder] = useState(null);
  const skipNextSave = useRef(true);
  const { items: menuItems, source: menuSource } = useMenu();
  const menuSyncKey = useRef(null);

  // Keep cart in sync with live WooCommerce menu (remove deleted, update prices/names/images)
  useEffect(() => {
    if (menuSource !== "woocommerce") return;

    const syncKey = menuItems.length
      ? menuItems
          .map(
            (item) =>
              `${item.id}:${item.price}:${item.name}:${item.imageUrl || ""}`
          )
          .join("|")
      : "empty-menu";
    if (menuSyncKey.current === syncKey) return;
    menuSyncKey.current = syncKey;

    const menuById = new Map(menuItems.map((item) => [String(item.id), item]));

    setCart((prevCart) => {
      if (!prevCart.length) return prevCart;

      const nextCart = prevCart
        .map((cartItem) => {
          if (cartItem.type && cartItem.type !== "menu") return cartItem;

          const liveItem = menuById.get(String(cartItem.id));
          if (!liveItem || liveItem.available === false) return null;

          return normalizeCartItem({
            ...cartItem,
            name: liveItem.name,
            price: liveItem.price,
            image: liveItem.image,
            imageUrl: liveItem.imageUrl,
            wcProductId: liveItem.wcProductId ?? cartItem.wcProductId,
          });
        })
        .filter(Boolean);

      return nextCart.length === prevCart.length &&
        nextCart.every(
          (item, index) =>
            item.id === prevCart[index]?.id &&
            pricesEqual(item.price, prevCart[index]?.price) &&
            item.name === prevCart[index]?.name
        )
        ? prevCart
        : nextCart;
    });
  }, [menuItems, menuSource]);

  useEffect(() => {
    loadCart();
    loadLastPlacedOrder().then(setLastPlacedOrder);
  }, []);

  const prevAuthUser = useRef(undefined);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      const prev = prevAuthUser.current;
      prevAuthUser.current = user;

      if (prev === undefined) {
        if (user) await loadCart();
        return;
      }

      if (prev && !user) {
        await clearCart(true);
      } else if (!prev && user) {
        await loadCart();
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!isLoading) {
      if (skipNextSave.current) {
        skipNextSave.current = false;
        return;
      }
      saveCart();
    }
  }, [cart, restaurantId, isLoading]);

  const loadCart = async () => {
    try {
      setIsLoading(true);
      const savedCart = await AsyncStorage.getItem('cart');
      const savedRestaurantId = await AsyncStorage.getItem('restaurantId');
      const remote = await loadCartFromDatabase();

      const localItems = savedCart
        ? JSON.parse(savedCart).map(normalizeCartItem)
        : [];
      const remoteItems = remote?.items?.length
        ? remote.items.map(normalizeCartItem)
        : [];

      let loaded = [];
      if (remoteItems.length > 0) {
        loaded = remoteItems;
        if (remote.restaurantId) setRestaurantId(remote.restaurantId);
      } else if (localItems.length > 0) {
        loaded = localItems;
      }

      skipNextSave.current = true;
      setCart(loaded);

      if (!remote?.restaurantId && savedRestaurantId) {
        setRestaurantId(savedRestaurantId);
      }
    } catch (error) {
      console.error('Error loading cart:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveCart = async () => {
    try {
      const normalized = cart.map(normalizeCartItem);
      await AsyncStorage.setItem('cart', JSON.stringify(normalized));
      if (restaurantId) {
        await AsyncStorage.setItem('restaurantId', restaurantId);
      } else {
        await AsyncStorage.removeItem('restaurantId');
      }
      await syncCartToDatabase(cart, restaurantId);
    } catch (error) {
      console.error('Error saving cart:', error);
    }
  };

  const addToCart = (item, newRestaurantId = null) => {
    try {
      setCart((prevCart) => {
        const itemRestaurantId = RESTAURANT_ID;

        if (prevCart.length === 0) {
          setRestaurantId(itemRestaurantId);
          return [normalizeCartItem({
            ...item,
            restaurantId: itemRestaurantId,
            quantity: item.quantity || 1,
          })];
        }

        if (!restaurantId) {
          setRestaurantId(itemRestaurantId);
        }

        const itemType = item.type || "menu";
        const existingItemIndex = prevCart.findIndex(
          (cartItem) =>
            cartItem.id === item.id &&
            (cartItem.type || "menu") === itemType
        );

        if (existingItemIndex >= 0) {
          // Item exists, increase quantity
          const updatedCart = [...prevCart];
          updatedCart[existingItemIndex] = {
            ...updatedCart[existingItemIndex],
            quantity: updatedCart[existingItemIndex].quantity + (item.quantity || 1),
          };
          return updatedCart;
        } else {
          // New item, add to cart
          return [
            ...prevCart,
            normalizeCartItem({
              ...item,
              restaurantId: itemRestaurantId,
              quantity: item.quantity || 1,
            }),
          ];
        }
      });
      if (item.type === 'menu' || !item.type) {
        AsyncStorage.setItem('lastSelectedMenuItem', item.name || '');
      }
      showToast(`${item.name} added to cart`, 'success');
    } catch (error) {
      console.error('Error adding to cart:', error);
      showToast('Could not add item to cart', 'error');
    }
  };

  const removeFromCart = (itemId, itemType = 'menu') => {
    try {
      setCart((prevCart) => {
        const newCart = prevCart.filter((item) => 
          !(item.id === itemId && item.type === itemType)
        );
        // Clear restaurant ID if cart is empty
        if (newCart.length === 0) {
          setRestaurantId(null);
        }
        return newCart;
      });
      showToast('Item removed from cart', 'info');
    } catch (error) {
      console.error('Error removing from cart:', error);
    }
  };

  const updateQuantity = (itemId, quantity, itemType = 'menu') => {
    try {
      const parsedQuantity = parseInt(quantity, 10);
      
      if (isNaN(parsedQuantity) || parsedQuantity <= 0) {
        removeFromCart(itemId, itemType);
        return;
      }

      setCart((prevCart) =>
        prevCart.map((item) =>
          item.id === itemId && item.type === itemType 
            ? { ...item, quantity: parsedQuantity } 
            : item
        )
      );
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  };

  const incrementQuantity = (itemId, itemType = 'menu') => {
    try {
      setCart((prevCart) =>
        prevCart.map((item) =>
          item.id === itemId && item.type === itemType 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        )
      );
    } catch (error) {
      console.error('Error incrementing quantity:', error);
    }
  };

  const decrementQuantity = (itemId, itemType = 'menu') => {
    try {
      setCart((prevCart) => {
        const item = prevCart.find((item) => 
          item.id === itemId && item.type === itemType
        );
        if (!item) return prevCart;

        if (item.quantity <= 1) {
         
          const newCart = prevCart.filter((item) => 
            !(item.id === itemId && item.type === itemType)
          );
          if (newCart.length === 0) {
            setRestaurantId(null);
          }
          return newCart;
        }

        return prevCart.map((item) =>
          item.id === itemId && item.type === itemType 
            ? { ...item, quantity: item.quantity - 1 } 
            : item
        );
      });
    } catch (error) {
      console.error('Error decrementing quantity:', error);
    }
  };

  const clearCart = async (silent = false) => {
    try {
      setCart([]);
      setRestaurantId(null);
      await AsyncStorage.multiRemove([
        'cart',
        'restaurantId',
        'lastSelectedMenuItem',
      ]);
      await clearCartFromDatabase();
      if (!silent) showToast('Cart cleared', 'info');
    } catch (error) {
      console.error('Error clearing cart:', error);
    }
  };

  const clearCartForLogout = async () => {
    await clearCart(true);
    setLastPlacedOrder(null);
    await clearLastPlacedOrder();
  };

  const setPlacedOrderSnapshot = async (order) => {
    setLastPlacedOrder(order);
    await saveLastPlacedOrder(order);
  };

  const dismissPlacedOrder = async () => {
    setLastPlacedOrder(null);
    await clearLastPlacedOrder();
  };

  /** Load items from a past order into the cart (replace or merge) */
  const reorderFromOrder = async (order, { mode = 'replace' } = {}) => {
    const cartItems = orderItemsFromOrder(order);
    if (!cartItems.length) {
      showToast('No items to reorder', 'error');
      return false;
    }

    skipNextSave.current = true;
    setRestaurantId(RESTAURANT_ID);

    if (mode === 'merge') {
      setCart((prevCart) => {
        const next = [...prevCart];
        cartItems.forEach((item) => {
          const itemType = item.type || 'menu';
          const idx = next.findIndex(
            (c) => c.id === item.id && (c.type || 'menu') === itemType
          );
          if (idx >= 0) {
            next[idx] = {
              ...next[idx],
              quantity: next[idx].quantity + item.quantity,
            };
          } else {
            next.push(item);
          }
        });
        return next;
      });
    } else {
      setCart(cartItems);
    }

    const count = cartItems.reduce((n, i) => n + (i.quantity || 1), 0);
    showToast(
      `Reorder ready — ${count} item${count === 1 ? '' : 's'} in cart`,
      'success'
    );
    return true;
  };

  const menuById = useMemo(
    () => new Map(menuItems.map((item) => [String(item.id), item])),
    [menuItems]
  );

  const getLiveCartItemPrice = useCallback(
    (cartItem) => {
      if (cartItem.type && cartItem.type !== "menu") {
        return parseFloat(cartItem.price) || 0;
      }
      const live = menuById.get(String(cartItem.id));
      const price = parseFloat(live?.price ?? cartItem.price);
      return Number.isNaN(price) ? 0 : price;
    },
    [menuById]
  );

  const getCartTotal = () => {
    try {
      return cart.reduce((total, item) => {
        const price = getLiveCartItemPrice(item);
        const quantity = parseInt(item.quantity, 10) || 0;
        return total + price * quantity;
      }, 0);
    } catch (error) {
      console.error('Error calculating cart total:', error);
      return 0;
    }
  };

  const getCartItemCount = () => {
    try {
      return cart.reduce((count, item) => {
        const quantity = parseInt(item.quantity, 10) || 0;
        return count + quantity;
      }, 0);
    } catch (error) {
      console.error('Error calculating item count:', error);
      return 0;
    }
  };

  const isItemInCart = (itemId, itemType = 'menu') => {
    return cart.some((item) => item.id === itemId && item.type === itemType);
  };

  const getItemQuantity = (itemId, itemType = 'menu') => {
    const item = cart.find((item) => item.id === itemId && item.type === itemType);
    return item ? item.quantity : 0;
  };

  const value = {
    cart,
    restaurantId,
    isLoading,
    addToCart,
    removeFromCart,
    updateQuantity,
    incrementQuantity,
    decrementQuantity,
    clearCart,
    clearCartForLogout,
    lastPlacedOrder,
    setPlacedOrderSnapshot,
    dismissPlacedOrder,
    reorderFromOrder,
    getCartTotal,
    getLiveCartItemPrice,
    getCartItemCount,
    isItemInCart,
    getItemQuantity,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};