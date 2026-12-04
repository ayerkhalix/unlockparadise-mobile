import { useCallback } from "react";
import { useFocusEffect } from "expo-router";
import { BackHandler } from "react-native";
import { SignInEntry } from "@/features/profile/sign-in-entry";
import { useAccount } from "@/lib/query/provider";
import { welcomeStore } from "@/lib/startup/welcome-store";

export function WelcomeEntry() {
  const { identity } = useAccount();
  const continueAsGuest = useCallback(() => welcomeStore.dismissEntry(), []);

  useFocusEffect(
    useCallback(() => {
      if (identity) {
        continueAsGuest();
        return;
      }
      const listener = BackHandler.addEventListener("hardwareBackPress", () => {
        continueAsGuest();
        return true;
      });
      return () => listener.remove();
    }, [continueAsGuest, identity]),
  );

  return <SignInEntry onContinueAsGuest={continueAsGuest} />;
}
