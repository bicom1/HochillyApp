import { Redirect } from "expo-router";

/** Staff use the main customer app — Profile → Settings → Staff tools */
export default function RestaurantAdminRedirect() {
  return <Redirect href="/home" />;
}
