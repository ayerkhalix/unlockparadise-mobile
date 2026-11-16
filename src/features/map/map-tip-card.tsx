import { useEffect, useState, type ComponentRef, type RefObject } from "react";
import { View, Text, type LayoutRectangle } from "react-native";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { Action } from "@/components/action";
import {
  tipPlacement,
  visibleTarget,
  type TipRect,
} from "@/lib/tutorial/placement";
import type { TutorialStep } from "@/lib/tutorial/controller";
import {
  floating,
  radius,
  spacing,
  tutorialMotion,
  typography,
  useAppTheme,
} from "@/theme";
import { mapTips, type MapTip } from "./map-guide";

type ViewRef = RefObject<ComponentRef<typeof View> | null>;

export function MapTipCard({
  step,
  root,
  anchor,
  marker,
  layout,
  toolbar,
  dock,
}: {
  step: TutorialStep<MapTip>;
  root: ViewRef;
  anchor?: ViewRef;
  marker?: TipRect;
  layout: LayoutRectangle;
  toolbar: number;
  dock: number;
}) {
  const { colors } = useAppTheme();
  const [size, setSize] = useState(0);
  const [measured, setMeasured] = useState<{
    target: TipRect;
    signature: string;
  }>();
  const width = Math.min(338, layout.width - spacing.page * 2);
  const signature = [
    layout.width,
    layout.height,
    toolbar,
    dock,
    marker?.x,
    marker?.y,
  ].join(":");
  const space = {
    x: spacing.page,
    y: toolbar + spacing.sm,
    width: layout.width - 2 * spacing.page,
    height: layout.height - dock - toolbar - 2 * spacing.sm,
  };
  useEffect(() => {
    if (marker || !root.current || !anchor?.current) return;
    let live = true;
    root.current.measureInWindow((rootX, rootY) => {
      if (!live) return;
      anchor.current?.measureInWindow((x, y, width, height) => {
        if (live)
          setMeasured({
            signature,
            target: { x: x - rootX, y: y - rootY, width, height },
          });
      });
    });
    return () => {
      live = false;
    };
  }, [anchor, marker, root, signature]);
  const target =
    marker ?? (measured?.signature === signature ? measured.target : undefined);
  const wholeMap = { x: 0, y: 0, width: layout.width, height: layout.height };
  const placement =
    target && visibleTarget(target, marker ? space : wholeMap)
      ? tipPlacement(target, space, width, size, spacing.sm)
      : undefined;
  if (width <= 0 || space.height < 80) return null;
  const content = (
    <>
      <Text
        accessibilityRole="header"
        style={{ ...typography.label, color: colors.text }}
      >
        {step.title}
      </Text>
      <Text style={{ ...typography.caption, color: colors.muted }}>
        {step.text}
      </Text>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "flex-end",
        }}
      >
        <Action
          label="Skip tips"
          variant="quiet"
          onPress={mapTips.skip}
          style={{ paddingHorizontal: spacing.sm }}
        />
        <Action
          label="Got it"
          variant="quiet"
          onPress={() => mapTips.acknowledge(step.key)}
          style={{ paddingHorizontal: spacing.sm }}
        />
      </View>
    </>
  );
  return (
    <View
      accessibilityElementsHidden={!placement}
      importantForAccessibility={placement ? "auto" : "no-hide-descendants"}
      pointerEvents={placement ? "auto" : "none"}
      onLayout={(event) => setSize(event.nativeEvent.layout.height)}
      style={{
        position: "absolute",
        ...(placement ?? { left: spacing.page, top: space.y, opacity: 0 }),
        zIndex: 4,
        width,
        backgroundColor: colors.surface,
        borderColor: colors.line,
        borderWidth: 1,
        borderRadius: radius.card,
        padding: spacing.md,
        ...floating,
      }}
    >
      {placement ? (
        <Animated.View
          entering={FadeIn.duration(tutorialMotion.hint).reduceMotion(
            ReduceMotion.System,
          )}
        >
          {content}
        </Animated.View>
      ) : (
        content
      )}
    </View>
  );
}
