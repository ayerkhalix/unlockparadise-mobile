import { Text } from "react-native";
import { spacing, useAppTheme } from "@/theme";
import { Action } from "./action";
import { BrandedWindow } from "./branded-window";

export function ChoiceDialog({
  title,
  message,
  drawer,
  compact,
  onClose,
  options,
}: {
  title: string;
  message?: string;
  drawer?: boolean;
  compact?: boolean;
  onClose: () => void;
  options: {
    label: string;
    selected?: boolean;
    tone?: "primary" | "destructive" | "cancel";
    busy?: boolean;
    keepOpen?: boolean;
    onPress?: () => void;
  }[];
}) {
  const { colors, typography } = useAppTheme();
  return (
    <BrandedWindow
      title={title}
      drawer={drawer}
      compact={compact}
      onClose={onClose}
    >
      {message && (
        <Text
          accessibilityLiveRegion={drawer ? "polite" : undefined}
          style={{
            ...(compact ? typography.caption : typography.body),
            color: colors.muted,
            marginBottom: spacing.sm,
          }}
        >
          {message}
        </Text>
      )}
      {options.map(({ label, selected, tone, busy, keepOpen, onPress }) => (
        <Action
          key={label}
          label={label}
          busy={busy}
          compact={compact}
          align={tone ? "center" : "leading"}
          variant={
            tone === "destructive"
              ? "danger"
              : tone === "primary"
                ? "primary"
                : "quiet"
          }
          selected={selected}
          trailingIcon={
            selected
              ? "check"
              : selected === undefined && !tone
                ? "chevron"
                : undefined
          }
          onPress={() => {
            if (!keepOpen) onClose();
            onPress?.();
          }}
        />
      ))}
    </BrandedWindow>
  );
}
