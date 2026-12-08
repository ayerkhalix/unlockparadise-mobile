import { Text, View } from "react-native";
import { spacing, useAppTheme } from "@/theme";
import { Action } from "./action";
import { BrandedWindow } from "./branded-window";
import type { IconName } from "./icon";

export function InfoDialog({
  title,
  message,
  icon,
  onClose,
}: {
  title: string;
  message: string;
  icon: IconName;
  onClose: () => void;
}) {
  const { colors, typography } = useAppTheme();
  return (
    <BrandedWindow
      title={title}
      icon={icon}
      onClose={onClose}
      footer={
        <View style={{ padding: spacing.xs, paddingTop: spacing.md }}>
          <Action label="Got it" onPress={onClose} />
        </View>
      }
    >
      <Text
        style={{
          ...typography.body,
          color: colors.muted,
          paddingHorizontal: spacing.xs,
          paddingVertical: spacing.sm,
        }}
      >
        {message}
      </Text>
    </BrandedWindow>
  );
}
