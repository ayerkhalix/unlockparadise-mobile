import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Action } from "@/components/action";
import { StatusPanel } from "@/components/status-panel";
import { completeGoogleCallback } from "@/lib/auth/actions";
import { takeAuthCallback } from "@/lib/auth/callback";
import { spacing } from "@/theme";

export default function AuthResult() {
  const attempted = useRef(false);
  const [success, setSuccess] = useState<boolean>();
  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;
    void completeGoogleCallback(takeAuthCallback()).then(setSuccess);
  }, []);
  return (
    <View style={{ padding: spacing.page, gap: spacing.md }}>
      <StatusPanel
        title={
          success === undefined
            ? "Finishing sign-in…"
            : success
              ? "Signed in"
              : "Sign-in link unavailable"
        }
        loading={success === undefined}
        message={
          success === false ? "Start a new sign-in from the app." : undefined
        }
      />
      {success !== undefined && (
        <Action
          label={success ? "Continue" : "Return to sign in"}
          onPress={() => {
            if (!success) router.replace("/sign-in");
            else if (router.canGoBack()) router.back();
            else router.replace("/profile");
          }}
        />
      )}
    </View>
  );
}
