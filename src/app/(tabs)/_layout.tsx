import { NativeTabs } from "expo-router/native-tabs";
import { isLiquidGlassAvailable } from "expo-glass-effect";
import { DynamicColorIOS, Platform } from "react-native";
import { palette, useAppTheme } from "@/theme";
export default function TabsLayout() {
  const { colors, typography } = useAppTheme();
  const systemGlass = Platform.OS === "ios" && isLiquidGlassAvailable();
  const tint = systemGlass
    ? DynamicColorIOS({
        light: palette.light.accent,
        dark: palette.dark.accent,
      })
    : colors.accent;
  const inactive = systemGlass
    ? DynamicColorIOS({ light: palette.light.muted, dark: palette.dark.muted })
    : colors.muted;
  return (
    <NativeTabs
      tintColor={tint}
      iconColor={{ default: inactive, selected: tint }}
      labelStyle={{
        default: { color: inactive, fontFamily: typography.caption.fontFamily },
        selected: { color: tint, fontFamily: typography.caption.fontFamily },
      }}
      labelVisibilityMode="labeled"
      backgroundColor={colors.surface}
      disableTransparentOnScrollEdge
      indicatorColor={colors.raised}
    >
      <NativeTabs.Trigger name="(map)">
        <NativeTabs.Trigger.Icon
          sf={{ default: "safari", selected: "safari.fill" }}
          md="explore"
        />
        <NativeTabs.Trigger.Label>Map</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="trips">
        <NativeTabs.Trigger.Icon
          sf={{ default: "suitcase", selected: "suitcase.fill" }}
          md="luggage"
        />
        <NativeTabs.Trigger.Label>Trips</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="saved">
        <NativeTabs.Trigger.Icon
          sf={{ default: "bookmark", selected: "bookmark.fill" }}
          md="bookmark"
        />
        <NativeTabs.Trigger.Label>Saved</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon
          sf={{
            default: "person.crop.circle",
            selected: "person.crop.circle.fill",
          }}
          md="person"
        />
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
