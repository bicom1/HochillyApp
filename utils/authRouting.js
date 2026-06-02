export const ROLES = {
  CUSTOMER: "customer",
  ADMIN: "admin",
  RESTAURANT_ADMIN: "restaurant_admin",
  DRIVER: "driver",
  RIDER: "rider",
};

export const SIGNUP_ROLES = [
  { id: "customer", label: "Customer", icon: "person-outline", desc: "Order food & track delivery" },
  { id: "driver", label: "Driver", icon: "bicycle-outline", desc: "Deliver orders on your bike" },
  { id: "admin", label: "Admin", icon: "shield-checkmark-outline", desc: "Same app + manage orders & menu" },
];

export const normalizeRole = (role) => {
  if (!role) return ROLES.CUSTOMER;
  const r = String(role).toLowerCase();
  if (r === "driver") return ROLES.RIDER;
  return r;
};

export const isAdminRole = (role) => {
  const r = normalizeRole(role);
  return r === ROLES.ADMIN || r === ROLES.RESTAURANT_ADMIN;
};

export const isDriverRole = (role) => {
  const r = normalizeRole(role);
  return r === ROLES.RIDER || r === ROLES.DRIVER;
};

export const isCustomerRole = (role) => !isAdminRole(role) && !isDriverRole(role);

export const getRouteForRole = (role) => {
  if (isAdminRole(role)) return "/home";
  if (isDriverRole(role)) return "/rider";
  return "/home";
};

export const persistSessionFromProfile = async (AsyncStorage, user, profile) => {
  await AsyncStorage.setItem("userId", user.uid);
  await AsyncStorage.setItem("userEmail", profile?.email || user.email || "");
  await AsyncStorage.setItem("userName", profile?.name || profile?.fullName || user.displayName || "");
  await AsyncStorage.setItem("userPhone", profile?.phoneNumber || "");
  await AsyncStorage.setItem("userRole", profile?.role || ROLES.CUSTOMER);
  await AsyncStorage.removeItem("isGuest");
};
