import { useContext } from "react";
import { Text } from "react-native";
import { palette, spacing, useAppTheme } from "@/theme";
import { Action } from "./action";
import { BrandedWindow, WindowDismiss } from "./branded-window";

type ChoiceDialogProps = {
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
    unread?: boolean;
    onPress?: () => void;
  }[];
};

export function ChoiceDialog({
  title,
  drawer,
  compact,
  onClose,
  message,
  options,
}: ChoiceDialogProps) {
  return (
    <BrandedWindow
      title={title}
      drawer={drawer}
      compact={compact}
      onClose={onClose}
    >
      <ChoiceRows
        message={message}
        drawer={drawer}
        compact={compact}
        options={options}
      />
    </BrandedWindow>
  );
}

function ChoiceRows({
  message,
  drawer,
  compact,
  options,
}: Pick<ChoiceDialogProps, "message" | "drawer" | "compact" | "options">) {
  const { colors, typography } = useAppTheme();
  const dismiss = useContext(WindowDismiss);
  return (
    <>
      {message && (
        <Text
          accessibilityLiveRegion={drawer ? "polite" : undefined}
          style={{
            ...(compact ? typography.caption : typography.body),
            color: drawer ? palette.dark.muted : colors.muted,
            marginBottom: spacing.sm,
          }}
        >
          {message}
        </Text>
      )}
      {options.map(
        ({ label, selected, tone, busy, keepOpen, unread, onPress }) => (
          <Action
            key={label}
            nativeTouch
            label={unread ? label + ", unread" : label}
            displayLabel={label}
            unread={unread}
            busy={busy}
            compact={compact}
            tone={drawer ? "photo" : undefined}
            textColor={drawer ? palette.dark.text : undefined}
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
              if (keepOpen) onPress?.();
              else dismiss(onPress);
            }}
          />
        ),
      )}
    </>
  );
}
