import { Tabs, useIsFocused, useSegments } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, Text, View, type ColorValue } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { Icon, type IconName } from "@/components/icon";
import { ProfileAvatar } from "@/features/profile/avatar";
import { useBucketlistFlight } from "@/features/saved/bucketlist-flight";
import { radius, useAppTheme } from "@/theme";

export const unstable_settings = { anchor: "(map)" };

const tabs = [
  { name: "destinations", title: "Browse", icon: "photos" },
  { name: "trips", title: "Itineraries", icon: "trips" },
  { name: "(map)", title: "Map", icon: "compass" },
  { name: "saved", title: "Bucketlist", icon: "bucket" },
  { name: "profile", title: "Profile", icon: "avatar" },
] satisfies {
  name: string;
  title: string;
  icon: IconName | "avatar";
}[];

export default function TabsLayout() {
  const { colors, typography } = useAppTheme();
  const focused = useIsFocused();
  const segments = useSegments();
  const compactLabels = segments[0] === "(tabs)" && segments[1] !== "(map)";
  const { target, setTargetVisible, pulse } = useBucketlistFlight();
  useEffect(() => {
    setTargetVisible(focused);
    return () => {
      setTargetVisible(false);
    };
  }, [focused, setTargetVisible]);
  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.get() }],
  }));
  return (
    <>
      <Tabs
        backBehavior="initialRoute"
        screenOptions={{
          headerShown: false,
          animation: "none",
          tabBarHideOnKeyboard: true,
          tabBarLabelPosition: "below-icon",
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelStyle: {
            fontFamily: typography.caption.fontFamily,
            fontSize: 10,
          },
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.line,
            borderTopWidth: StyleSheet.hairlineWidth,
            overflow: "visible",
          },
          tabBarIconStyle: { width: 42, height: 28 },
        }}
      >
        {tabs.map(({ name, title, icon }) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title,
              ...(compactLabels && {
                tabBarAccessibilityLabel: title,
                tabBarItemStyle: { paddingHorizontal: 1 },
                tabBarLabel: ({
                  color,
                  focused,
                }: {
                  color: ColorValue | null;
                  focused: boolean;
                }) => (
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                    maxFontSizeMultiplier={1.3}
                    style={{
                      ...(focused ? typography.label : typography.caption),
                      color: color ?? colors.muted,
                      fontSize: 11,
                      lineHeight: 14,
                      includeFontPadding: false,
                      maxWidth: "100%",
                    }}
                  >
                    {title}
                  </Text>
                ),
              }),
              tabBarIcon: ({ focused }) => (
                <View
                  accessible={false}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{
                    width: 42,
                    minHeight: 28,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: radius.pill,
                    backgroundColor: focused ? colors.raised : "transparent",
                  }}
                >
                  {icon === "compass" ? (
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        marginTop: -10,
                        borderWidth: 3,
                        borderColor: colors.surface,
                        backgroundColor: colors.action,
                        borderRadius: radius.pill,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon name="compass" size={25} color={colors.onAction} />
                    </View>
                  ) : icon === "avatar" ? (
                    <ProfileAvatar size={25} />
                  ) : icon === "bucket" ? (
                    <View ref={target} collapsable={false}>
                      <Animated.View style={pulseStyle}>
                        <Icon
                          name="bucket"
                          size={20}
                          color={focused ? colors.accent : colors.muted}
                        />
                      </Animated.View>
                    </View>
                  ) : (
                    <Icon
                      name={icon}
                      size={20}
                      color={focused ? colors.accent : colors.muted}
                    />
                  )}
                </View>
              ),
            }}
          />
        ))}
      </Tabs>
    </>
  );
}
