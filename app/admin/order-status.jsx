import { Redirect } from "expo-router";

export default function AdminOrderStatusRedirect() {
  return <Redirect href="/settings/manage-orders" />;
}
