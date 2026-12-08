import { useCallback, useRef } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { BackHandler } from "react-native";
import { SignInEntry } from "@/features/profile/sign-in-entry";
import { useAccount } from "@/lib/query/provider";

export default function SignInRoute() {
  const { identity, restoring } = useAccount();
  const { source } = useLocalSearchParams<{ source?: string }>();
  const signedOut = source === "sign-out";
  const sawGuest = useRef(false);
  const leave = useCallback(() => {
    if (signedOut) router.dismissTo("/");
    else if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [signedOut]);

  useFocusEffect(
    useCallback(() => {
      if (!identity && !restoring) sawGuest.current = true;
      if (identity && (!signedOut || sawGuest.current)) {
        leave();
        return;
      }
      if (!signedOut) return;
      const back = BackHandler.addEventListener("hardwareBackPress", () => {
        leave();
        return true;
      });
      return () => back.remove();
    }, [identity, leave, restoring, signedOut]),
  );

  return <SignInEntry onContinueAsGuest={leave} />;
}
