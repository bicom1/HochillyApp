import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { auth } from "../config/firebaseConfig";
import { getUserProfile } from "../utils/userService";
import { isAdminRole, isDriverRole, isCustomerRole } from "../utils/authRouting";

export const useRoleGuard = (allowed) => {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const uid = auth.currentUser?.uid || (await AsyncStorage.getItem("userId"));
        if (!uid) {
          if (!cancelled) router.replace("/signin");
          return;
        }
        const profile = await getUserProfile(uid);
        const r = profile?.role || (await AsyncStorage.getItem("userRole")) || "customer";
        if (cancelled) return;
        setRole(r);

        const ok =
          (allowed === "admin" && isAdminRole(r)) ||
          (allowed === "driver" && isDriverRole(r)) ||
          (allowed === "customer" && isCustomerRole(r));

        if (!ok) {
          if (isAdminRole(r)) router.replace("/home");
          else if (isDriverRole(r)) router.replace("/rider");
          else router.replace("/home");
          return;
        }
        setReady(true);
      } catch {
        if (!cancelled) router.replace("/signin");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [allowed]);

  return { ready, role };
};
