import { useCallback } from "react";
import { router, useFocusEffect } from "expo-router";
import { Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { MembershipComparison } from "@/features/profile/membership-comparison";
import { WebsiteAction } from "@/features/profile/website-action";
import { useAccount } from "@/lib/query/provider";
import { welcomeStore } from "@/lib/startup/welcome-store";
import { spacing, useAppTheme } from "@/theme";

export default function SignUpRoute() {
  const { colors, typography } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  const { identity } = useAccount();
  useFocusEffect(
    useCallback(() => {
      if (!identity) return;
      if (router.canGoBack()) router.back();
      else router.replace("/profile");
    }, [identity]),
  );
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        padding: spacing.page,
        paddingBottom: spacing.page + bottom,
        gap: spacing.lg,
        width: "100%",
        maxWidth: 600,
        alignSelf: "center",
      }}
    >
      <View style={{ gap: spacing.xs }}>
        <EditorialTitle size="display" accessibilityRole="header">
          Explore Palawan your way
        </EditorialTitle>
        <Text style={{ ...typography.body, color: colors.muted }}>
          Compare what’s included before you create an account.
        </Text>
      </View>
      <MembershipComparison guest />
      <View style={{ gap: spacing.sm }}>
        {Platform.OS === "web" ? (
          <WebsiteAction
            label="Create free account"
            destination="/join/"
            variant="primary"
          />
        ) : (
          <Action
            label="Create free account"
            onPress={() => router.push("/sign-up-email")}
          />
        )}
        <Action
          label="View Explorer+ membership"
          variant="secondary"
          trailingIcon="arrow"
          onPress={() => router.push("/membership-details")}
        />
        <Action
          label="Continue as guest"
          variant="quiet"
          onPress={() => {
            welcomeStore.dismissEntry();
            router.dismissTo("/");
          }}
        />
      </View>
      <View style={{ gap: spacing.xs }}>
        <WebsiteAction label="Privacy Policy" destination="/privacy-policy/" />
        <WebsiteAction label="Terms and Conditions" destination="/terms/" />
      </View>
    </ScrollView>
  );
}
