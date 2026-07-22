import { Stack } from "expo-router";
import "../global.css";
import { CartProvider } from "../store/cartContext";
import { FavoritesProvider } from "../store/favoritesContext";
import { ToastProvider } from "../store/toastContext";
import { LocationProvider } from "../store/locationContext";
import { MenuProvider } from "../store/menuContext";
import { OrderNotificationProvider } from "../store/orderNotificationContext";
import { usePasswordResetDeepLink } from "../hooks/usePasswordResetDeepLink";

function RootNavigator() {
  usePasswordResetDeepLink();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      {/* Splash screens temporarily disabled
      <Stack.Screen
        name="onboarding"
        options={{ gestureEnabled: false, animation: "fade" }}
      />
      */}
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="restaurant/[restaurant]" />
      <Stack.Screen name="menu/[id]" />
      <Stack.Screen name="checkout" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ToastProvider>
      <OrderNotificationProvider>
        <LocationProvider>
          <MenuProvider>
            <CartProvider>
              <FavoritesProvider>
                <RootNavigator />
              </FavoritesProvider>
            </CartProvider>
          </MenuProvider>
        </LocationProvider>
      </OrderNotificationProvider>
    </ToastProvider>
  );
}
