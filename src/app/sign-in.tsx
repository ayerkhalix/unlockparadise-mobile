import { useCallback } from "react";
import { router, useFocusEffect } from "expo-router";
import { SignInEntry } from "@/features/profile/sign-in-entry";
import { useAccount } from "@/lib/query/provider";

export default function SignInRoute() {
  const { identity } = useAccount();
  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (identity) leave();
    }, [identity, leave]),
  );

  return <SignInEntry onContinueAsGuest={leave} />;
}
