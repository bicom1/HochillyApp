import { Stack } from "expo-router";
import "../global.css";
import { CartProvider } from "../store/cartContext";
import { FavoritesProvider } from "../store/favoritesContext";
import { ToastProvider } from "../store/toastContext";
import { LocationProvider } from "../store/locationContext";
import { usePasswordResetDeepLink } from "../hooks/usePasswordResetDeepLink";

function RootNavigator() {
  usePasswordResetDeepLink();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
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
      <LocationProvider>
        <CartProvider>
          <FavoritesProvider>
            <RootNavigator />
          </FavoritesProvider>
        </CartProvider>
      </LocationProvider>
    </ToastProvider>
  );
}
