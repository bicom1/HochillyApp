import { useEffect } from "react";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { parsePasswordResetUrl } from "../utils/passwordReset";

/**
 * When user taps the reset link in email, open the in-app reset screen.
 */
export function usePasswordResetDeepLink() {
  const router = useRouter();

  useEffect(() => {
    const openResetIfNeeded = (url) => {
      const parsed = parsePasswordResetUrl(url);
      if (!parsed?.oobCode) return;

      router.push({
        pathname: "/reset-password",
        params: { oobCode: parsed.oobCode },
      });
    };

    Linking.getInitialURL().then((url) => {
      if (url) openResetIfNeeded(url);
    });

    const subscription = Linking.addEventListener("url", ({ url }) => {
      openResetIfNeeded(url);
    });

    return () => subscription.remove();
  }, [router]);
}
