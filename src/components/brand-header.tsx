import { Image } from "expo-image";
import { useIsFocused, useRouter } from "expo-router";
import { useContext, useState } from "react";
import {
  StyleSheet,
  View,
  useWindowDimensions,
  type ViewProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { signOutCurrentDevice } from "@/lib/auth/actions";
import { useAccount } from "@/lib/query/provider";
import { usePushInbox } from "@/features/notifications/inbox-queries";
import { LaunchInProgress } from "@/lib/startup/map-surface";
import { brand, spacing, useAppTheme } from "@/theme";
import { ChoiceDialog } from "./choice-dialog";
import { BrandWordmark } from "./brand-wordmark";
import { RoundAction } from "./round-action";

const menu = [
  { label: "About", route: "/about" },
  { label: "Membership", route: "/membership-details" },
  { label: "Merchandise", route: "/merchandise" },
  { label: "Notifications", route: "/notification-inbox" },
  { label: "Help", route: "/help" },
  { label: "Settings", route: "/profile-settings" },
] as const;

export function BrandHeader({
  overPhoto = false,
  compact = false,
  onLayout,
}: {
  overPhoto?: boolean;
  compact?: boolean;
  onLayout?: ViewProps["onLayout"];
}) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { identity, restoring } = useAccount();
  const focused = useIsFocused();
  const launching = useContext(LaunchInProgress);
  const inbox = usePushInbox(focused && !launching);
  const unread = (inbox.data?.pages[0]?.unread ?? 0) > 0;
  const titleColor = overPhoto ? brand.photoPanel : colors.text;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const markSize = compact ? 28 : 34;
  const brandWidth =
    width -
    insets.left -
    insets.right -
    2 * (spacing.page + spacing.sm) -
    markSize -
    48;
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string>();

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError(undefined);
    const failure = await signOutCurrentDevice();
    setSigningOut(false);
    if (failure) setSignOutError(failure);
    else {
      setMenuOpen(false);
      router.push({ pathname: "/sign-in", params: { source: "sign-out" } });
    }
  }

  return (
    <View
      onLayout={onLayout}
      pointerEvents="box-none"
      style={[
        {
          paddingTop:
            (compact && !overPhoto ? 0 : insets.top) +
            (compact ? spacing.xs : spacing.sm),
          paddingBottom: compact ? spacing.xs : spacing.sm,
          paddingLeft: insets.left + spacing.page,
          paddingRight: insets.right + spacing.page,
        },
        overPhoto && styles.overPhoto,
      ]}
    >
      {overPhoto && <View pointerEvents="none" style={styles.shade} />}
      <View pointerEvents="box-none" style={styles.row}>
        <Image
          source={require("../../assets/brand/mark.png")}
          style={{
            width: markSize,
            height: markSize,
            borderRadius: compact ? 9 : 11,
          }}
          accessible={false}
        />
        <BrandWordmark
          width={brandWidth}
          color={titleColor}
          taglineColor={overPhoto ? brand.photoPanel : colors.muted}
        />
        <RoundAction
          icon="menu"
          nativeTouch={compact && !overPhoto}
          label={unread ? "Open menu, unread notifications" : "Open menu"}
          color={titleColor}
          unread={unread}
          expanded={menuOpen}
          onPress={() => setMenuOpen(true)}
        />
      </View>
      {menuOpen && (
        <ChoiceDialog
          title="Menu"
          drawer
          message={identity ? signOutError : undefined}
          onClose={() => setMenuOpen(false)}
          options={[
            ...menu.map(({ label, route }) => ({
              label,
              unread: route === "/notification-inbox" && unread,
              onPress: () => router.push(route),
            })),
            ...(!identity && !restoring
              ? [
                  {
                    label: "Sign in",
                    onPress: () => router.push("/sign-in-email"),
                  },
                  { label: "Register", onPress: () => router.push("/sign-up") },
                ]
              : []),
            ...(identity
              ? [
                  {
                    label: "Sign out",
                    tone: "destructive" as const,
                    busy: signingOut,
                    keepOpen: true,
                    onPress: () => void signOut(),
                  },
                ]
              : []),
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overPhoto: { position: "absolute", top: 0, left: 0, right: 0 },
  shade: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: -spacing.lg,
    experimental_backgroundImage:
      "linear-gradient(180deg, rgba(9,26,39,0.72) 0%, rgba(9,26,39,0.46) 57%, rgba(9,26,39,0) 100%)",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 48,
  },
});
