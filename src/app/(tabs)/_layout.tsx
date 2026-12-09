import { Tabs, useIsFocused, useSegments } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, type IconName } from "@/components/icon";
import { MapTabCompass, MapTabNeedle } from "@/features/map/map-tab-compass";
import { ProfileAvatar } from "@/features/profile/avatar";
import { useBucketlistFlight } from "@/features/saved/bucketlist-flight";
import { brand, radius, spacing, useAppTheme } from "@/theme";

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

const dockTop = 9;
const dockHeight = 66;
const dockMaxWidth = 488;
const compassSize = 50;
const compassCrown = compassSize + 8;

export default function TabsLayout() {
  const { colors, scheme, typography } = useAppTheme();
  const focused = useIsFocused();
  const segments = useSegments();
  const mapSelected = segments[0] === "(tabs)" && segments[1] === "(map)";
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const dockSide = Math.max(
    Math.max(insets.left, insets.right) + spacing.sm,
    (width - dockMaxWidth) / 2,
  );
  const dockBottom = insets.bottom + spacing.xs;
  const labelFontScale = width < 360 ? 1.2 : 1.3;
  const labelSpace = Math.max(
    0,
    Math.ceil((Math.min(fontScale, labelFontScale) - 1) * 15),
  );
  const dockOutline = colors.accent + (scheme === "dark" ? "a3" : "66");
  const bearing = useSharedValue(0);
  const northReset = useRef<(() => void) | undefined>(undefined);
  const [canResetNorth, setCanResetNorth] = useState(false);
  const registerNorthReset = useCallback((reset: () => void) => {
    northReset.current = reset;
    setCanResetNorth(true);
    return () => {
      if (northReset.current === reset) {
        northReset.current = undefined;
        setCanResetNorth(false);
      }
    };
  }, []);
  const compass = useMemo(
    () => ({ bearing, registerNorthReset }),
    [bearing, registerNorthReset],
  );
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
    <MapTabCompass value={compass}>
      <Tabs
        backBehavior="initialRoute"
        screenOptions={{
          headerShown: false,
          animation: "none",
          tabBarHideOnKeyboard: true,
          tabBarLabelPosition: "below-icon",
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: {
            backgroundColor: mapSelected ? brand.mapOcean : colors.background,
            borderTopWidth: 0,
            elevation: 0,
            height: dockTop + dockHeight + labelSpace + dockBottom,
            paddingHorizontal: dockSide + spacing.xs,
            paddingBottom: dockBottom,
          },
          tabBarBackground: () => (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <View
                style={[
                  styles.dock,
                  {
                    borderColor: dockOutline,
                    backgroundColor: colors.surface,
                    left: dockSide,
                    right: dockSide,
                    bottom: dockBottom,
                  },
                ]}
              />
              <View style={styles.crownClip}>
                <View
                  style={[
                    styles.crown,
                    {
                      borderColor: dockOutline,
                      backgroundColor: colors.surface,
                    },
                  ]}
                />
              </View>
            </View>
          ),
          tabBarIconStyle: { width: compassSize, height: compassSize },
        }}
      >
        {tabs.map(({ name, title, icon }) => (
          <Tabs.Screen
            key={name}
            name={name}
            listeners={
              name === "(map)"
                ? ({ navigation }) => ({
                    tabPress: (event) => {
                      const reset = northReset.current;
                      if (reset && navigation.isFocused()) {
                        event.preventDefault();
                        reset();
                      }
                    },
                  })
                : undefined
            }
            options={{
              title,
              tabBarAccessibilityLabel:
                icon === "compass" && mapSelected && canResetNorth
                  ? "Map, reset to north"
                  : title,
              tabBarLabel: ({ color, focused }) => (
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  maxFontSizeMultiplier={labelFontScale}
                  style={[
                    focused ? typography.label : typography.caption,
                    styles.label,
                    { color },
                  ]}
                >
                  {title}
                </Text>
              ),
              tabBarIcon: ({ focused }) => (
                <View
                  accessible={false}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={
                    icon === "compass"
                      ? [
                          styles.compass,
                          {
                            backgroundColor: focused
                              ? colors.action
                              : colors.raised,
                          },
                        ]
                      : [
                          styles.icon,
                          focused && { backgroundColor: colors.raised },
                        ]
                  }
                >
                  {icon === "compass" ? (
                    <MapTabNeedle
                      bearing={bearing}
                      color={focused ? colors.onAction : colors.accent}
                    />
                  ) : icon === "avatar" ? (
                    <ProfileAvatar size={26} />
                  ) : icon === "bucket" ? (
                    <View ref={target} collapsable={false}>
                      <Animated.View style={pulseStyle}>
                        <Icon
                          name="bucket"
                          size={21}
                          color={focused ? colors.accent : colors.muted}
                        />
                      </Animated.View>
                    </View>
                  ) : (
                    <Icon
                      name={icon}
                      size={21}
                      color={focused ? colors.accent : colors.muted}
                    />
                  )}
                </View>
              ),
            }}
          />
        ))}
      </Tabs>
    </MapTabCompass>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: "absolute",
    top: dockTop,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  // Paint the top of the compass housing over the pill's border.
  crownClip: {
    alignSelf: "center",
    position: "absolute",
    top: 0,
    width: compassCrown,
    height: dockTop + 1,
    overflow: "hidden",
  },
  crown: {
    width: compassCrown,
    height: compassCrown,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  compass: {
    width: compassSize,
    height: compassSize,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    width: 40,
    height: 30,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ translateY: 3 }],
  },
  label: {
    fontSize: 11,
    lineHeight: 15,
    includeFontPadding: false,
    maxWidth: "100%",
    textAlign: "center",
  },
});
