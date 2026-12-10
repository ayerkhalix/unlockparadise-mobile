import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Platform, ScrollView, Text, View } from "react-native";
import {
  GestureDetector,
  Pressable,
  usePanGesture,
} from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Action } from "@/components/action";
import { BrandedWindow } from "@/components/branded-window";
import { Icon, type IconName } from "@/components/icon";
import { featuresForCategories } from "@/lib/api/destination-features";
import {
  defaultDiscoveryFilters,
  travelTimeLimit,
  travelTimeStep,
  type DiscoveryFilters,
} from "@/lib/api/discovery-filters";
import { filterAccent, radius, spacing, useAppTheme } from "@/theme";

type Facet = { value: string; label: string; icon: IconName };
const transport: Facet[] = [
  { value: "motorcycle", label: "Motorcycle", icon: "motorcycle" },
  { value: "car", label: "Car", icon: "transport" },
  { value: "4x4", label: "4×4", icon: "transport" },
  { value: "boat", label: "Boat", icon: "islands" },
  { value: "hike", label: "Hike", icon: "walk" },
];
const featureIcons: Record<string, IconName> = {
  sunrise: "sunrise",
  sunset: "sunset",
  surf: "surf",
  kubo: "stay",
  accommodation: "stay",
  beach: "beach",
  water: "river",
  rivers: "river",
  waterfalls: "waterfall",
  food: "food",
  activities: "activity",
  culture: "culture",
  experience: "compass",
  souvenirs: "saved",
};
export function BrowseFilters({
  category = "",
  filters,
  onApply,
  onReset,
  onClose,
}: {
  category?: string;
  filters: DiscoveryFilters;
  onApply: (filters: DiscoveryFilters) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(filters);

  function toggleFacet(key: "access" | "assets", value: string) {
    setDraft((current) => ({
      ...current,
      [key]: current[key].includes(value)
        ? current[key].filter((item) => item !== value)
        : [...current[key], value],
    }));
  }

  return (
    <BrandedWindow
      title="Filters"
      onClose={onClose}
      footer={
        <View
          style={{
            flexDirection: "row",
            gap: spacing.sm,
            marginTop: spacing.sm,
          }}
        >
          <Action
            label="Reset"
            variant="quiet"
            onPress={() => {
              setDraft(defaultDiscoveryFilters);
              onReset();
            }}
          />
          <Action
            label="Apply filters"
            style={{ flex: 1 }}
            onPress={() => onApply(draft)}
          />
        </View>
      }
    >
      <FilterGroup label="Accessible by" singleRow>
        {transport.map(({ value, label, icon }) => (
          <FilterChip
            key={value}
            label={label}
            icon={icon}
            selected={draft.access.includes(value)}
            onPress={() => toggleFacet("access", value)}
          />
        ))}
      </FilterGroup>
      <FilterGroup label="Destination features">
        {featuresForCategories(category ? [category] : []).map(
          ({ key, value, label }) => (
            <FilterChip
              key={value}
              label={label}
              icon={featureIcons[key]}
              selected={draft.assets.includes(value)}
              onPress={() => toggleFacet("assets", value)}
            />
          ),
        )}
        <FilterChip
          label="Explorer+ only"
          icon="lock"
          selected={draft.explorerPlus}
          onPress={() =>
            setDraft((current) => ({
              ...current,
              explorerPlus: !current.explorerPlus,
            }))
          }
        />
      </FilterGroup>
      <FilterGroup>
        <TravelTimeRange
          minimum={draft.minimum}
          maximum={draft.maximum}
          onChange={(bound, value) =>
            setDraft((current) => ({
              ...current,
              [bound]:
                bound === "minimum"
                  ? Math.min(value, current.maximum - travelTimeStep)
                  : Math.max(value, current.minimum + travelTimeStep),
            }))
          }
        />
      </FilterGroup>
    </BrandedWindow>
  );
}

function FilterGroup({
  label,
  singleRow = false,
  children,
}: {
  label?: string;
  singleRow?: boolean;
  children: ReactNode;
}) {
  const { colors, typography } = useAppTheme();
  return (
    <View
      style={{
        gap: spacing.xs,
        padding: spacing.sm,
        borderWidth: 1,
        borderColor: colors.line,
        borderRadius: radius.control,
      }}
    >
      {label && (
        <Text
          accessibilityRole="header"
          style={{ ...typography.labelStrong, color: colors.text }}
        >
          {label}
        </Text>
      )}
      {singleRow ? (
        <ScrollView
          horizontal
          nestedScrollEnabled
          contentContainerStyle={{ gap: spacing.xs }}
        >
          {children}
        </ScrollView>
      ) : (
        <View
          style={
            label
              ? { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }
              : undefined
          }
        >
          {children}
        </View>
      )}
    </View>
  );
}

function FilterChip({
  label,
  icon,
  selected,
  onPress,
}: {
  label: string;
  icon?: IconName;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors, scheme, typography } = useAppTheme();
  const ink = filterAccent[scheme];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        maxWidth: "100%",
        minHeight: 48,
        paddingHorizontal: spacing.sm,
        gap: spacing.xs,
        borderWidth: 1,
        borderColor: selected ? ink : colors.line,
        borderRadius: radius.control,
        backgroundColor: selected || pressed ? colors.raised : colors.surface,
      })}
    >
      {icon && <Icon name={icon} size={16} color={ink} />}
      <Text style={{ ...typography.captionStrong, color: ink, flexShrink: 1 }}>
        {label}
      </Text>
    </Pressable>
  );
}

const thumbTarget = 44;
const timeTicks = [0, 20, 40, 60, travelTimeLimit];
const thumbSettle = {
  duration: 145,
  easing: Easing.out(Easing.cubic),
  reduceMotion: ReduceMotion.System,
};

function roundedTime(value: number) {
  "worklet";
  return Math.round(value / travelTimeStep) * travelTimeStep;
}

function TravelTimeRange({
  minimum,
  maximum,
  onChange,
}: {
  minimum: number;
  maximum: number;
  onChange: (bound: "minimum" | "maximum", value: number) => void;
}) {
  const { colors, scheme, typography } = useAppTheme();
  const ink = filterAccent[scheme];
  const [width, setWidth] = useState(0);
  const span = Math.max(0, width - thumbTarget);
  const lower = useSharedValue(minimum);
  const upper = useSharedValue(maximum);
  const [[shownMin, shownMax], reportRange] = useState([minimum, maximum]);
  const setReadout = useCallback(
    (min: number, max: number) => reportRange([min, max]),
    [],
  );
  const clipTrack = useAnimatedStyle(() => ({
    transform: [{ translateX: (span * lower.get()) / travelTimeLimit }],
  }));
  const fillTrack = useAnimatedStyle(() => ({
    transform: [{ scaleX: (upper.get() - lower.get()) / travelTimeLimit }],
  }));
  useAnimatedReaction(
    () => [roundedTime(lower.get()), roundedTime(upper.get())],
    ([min, max], previous) => {
      if (min !== previous?.[0] || max !== previous?.[1])
        scheduleOnRN(setReadout, min, max);
    },
  );
  const label =
    shownMax === travelTimeLimit
      ? shownMin === 0
        ? "Any"
        : `${shownMin}+ min`
      : `${shownMin}–${shownMax} min`;
  return (
    <View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          gap: spacing.sm,
        }}
      >
        <Text
          accessibilityRole="header"
          style={{ ...typography.labelStrong, color: colors.text }}
        >
          Travel time
        </Text>
        <Text style={{ ...typography.label, color: ink }}>{label}</Text>
      </View>
      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{ height: thumbTarget }}
      >
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: thumbTarget / 2 - 2,
            left: thumbTarget / 2,
            width: span,
            height: 4,
            borderRadius: radius.pill,
            backgroundColor: colors.line,
          }}
        />
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              top: thumbTarget / 2 - 2,
              left: thumbTarget / 2,
              width: span,
              height: 4,
            },
            clipTrack,
          ]}
        >
          <Animated.View
            style={[
              {
                width: "100%",
                height: 4,
                borderRadius: radius.pill,
                backgroundColor: ink,
                transformOrigin: "left center",
              },
              fillTrack,
            ]}
          />
        </Animated.View>
        {span > 0 && (
          <>
            <TravelThumb
              label="Minimum travel time"
              value={minimum}
              min={0}
              max={maximum - travelTimeStep}
              position={lower}
              other={upper}
              bound="minimum"
              span={span}
              onChange={(value) => onChange("minimum", value)}
            />
            <TravelThumb
              label="Maximum travel time"
              value={maximum}
              min={minimum + travelTimeStep}
              max={travelTimeLimit}
              position={upper}
              other={lower}
              bound="maximum"
              span={span}
              onChange={(value) => onChange("maximum", value)}
            />
          </>
        )}
      </View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingHorizontal: spacing.sm,
        }}
      >
        {timeTicks.map((tick) => (
          <Text
            key={tick}
            style={{ ...typography.caption, color: colors.muted }}
          >
            {tick === travelTimeLimit ? `${tick}+` : tick}
          </Text>
        ))}
      </View>
    </View>
  );
}

function TravelThumb({
  label,
  value,
  min,
  max,
  span,
  position,
  other,
  bound,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  span: number;
  position: SharedValue<number>;
  other: SharedValue<number>;
  bound: "minimum" | "maximum";
  onChange: (value: number) => void;
}) {
  const { colors } = useAppTheme();
  const start = useSharedValue(value);
  useEffect(() => {
    position.set(withTiming(value, thumbSettle));
  }, [position, value]);
  const translated = useAnimatedStyle(() => ({
    transform: [
      { translateX: (span * (position.get() - value)) / travelTimeLimit },
    ],
  }));
  const pan = usePanGesture({
    activeOffsetX: [-3, 3],
    failOffsetY: [-10, 10],
    maxPointers: 1,
    onActivate: () => {
      cancelAnimation(position);
      start.set(position.get());
    },
    onUpdate: ({ translationX }) => {
      const low = bound === "minimum" ? 0 : other.get() + travelTimeStep;
      const high =
        bound === "maximum" ? travelTimeLimit : other.get() - travelTimeStep;
      const drag = start.get() + (translationX / span) * travelTimeLimit;
      position.set(Math.min(high, Math.max(low, drag)));
    },
    onDeactivate: ({ canceled }) => {
      const next = Math.min(max, Math.max(min, roundedTime(position.get())));
      if (canceled || next === value)
        position.set(withTiming(value, thumbSettle));
      else scheduleOnRN(onChange, next);
    },
  });
  const step = (direction: number) =>
    onChange(Math.min(max, Math.max(min, value + direction * travelTimeStep)));
  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <Animated.View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{
          min,
          max,
          now: value,
          text:
            value === travelTimeLimit
              ? "80 minutes or more"
              : `${value} minutes`,
        }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={({ nativeEvent }) =>
          step(nativeEvent.actionName === "increment" ? 1 : -1)
        }
        tabIndex={Platform.OS === "web" ? 0 : undefined}
        onKeyDown={(event) => {
          const { key } = event.nativeEvent;
          if (key === "ArrowLeft" || key === "ArrowDown") step(-1);
          else if (key === "ArrowRight" || key === "ArrowUp") step(1);
          else return;
          event.preventDefault();
        }}
        style={[
          {
            position: "absolute",
            // Keep the settled hit target at the thumb's actual position.
            left: (span * value) / travelTimeLimit,
            width: thumbTarget,
            height: thumbTarget,
            alignItems: "center",
            justifyContent: "center",
          },
          translated,
        ]}
      >
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: radius.pill,
            borderWidth: 2,
            borderColor: colors.accent,
            backgroundColor: colors.surface,
          }}
        />
      </Animated.View>
    </GestureDetector>
  );
}
