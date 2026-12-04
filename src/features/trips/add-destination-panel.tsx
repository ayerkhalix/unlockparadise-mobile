import { Pressable, Text, TextInput, View } from "react-native";
import { Icon } from "@/components/icon";
import { radius, spacing, useAppTheme } from "@/theme";

export function AddDestinationPanel({
  search,
  onExplore,
  disabled = false,
}: {
  search: (() => void) | { value: string; onChange: (value: string) => void };
  onExplore: () => void;
  disabled?: boolean;
}) {
  const { colors, typography } = useAppTheme();
  const row = {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderRadius: radius.control - 3,
    borderWidth: 1,
    borderColor: colors.line,
  } as const;
  const searchIcon = <Icon name="search" color={colors.accent} size={19} />;
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.surface,
        borderRadius: radius.card,
        borderCurve: "continuous",
        padding: spacing.sm + 2,
        gap: spacing.sm,
      }}
    >
      <Text
        accessibilityRole="header"
        style={{ ...typography.bodyEmphasis, color: colors.text }}
      >
        Add destination
      </Text>
      {typeof search === "function" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search destination"
          disabled={disabled}
          onPress={search}
          style={({ pressed }) => [
            row,
            {
              backgroundColor: pressed ? colors.raised : colors.background,
              opacity: disabled ? 0.55 : 1,
            },
          ]}
        >
          {searchIcon}
          <Text style={{ ...typography.body, flex: 1, color: colors.muted }}>
            Search destination
          </Text>
        </Pressable>
      ) : (
        <View style={[row, { backgroundColor: colors.background }]}>
          {searchIcon}
          <TextInput
            accessibilityLabel="Search destination"
            placeholder="Search destination"
            placeholderTextColor={colors.muted}
            value={search.value}
            onChangeText={search.onChange}
            autoFocus
            returnKeyType="search"
            maxLength={200}
            style={{
              ...typography.body,
              flex: 1,
              minHeight: 44,
              color: colors.text,
            }}
          />
          {!!search.value && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => search.onChange("")}
              hitSlop={6}
              style={{
                alignItems: "center",
                justifyContent: "center",
                minWidth: 34,
                minHeight: 44,
              }}
            >
              <Icon name="close" size={16} color={colors.muted} />
            </Pressable>
          )}
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onExplore}
        style={({ pressed }) => [
          row,
          {
            backgroundColor: colors.action,
            borderColor: colors.action,
            opacity: disabled ? 0.55 : pressed ? 0.84 : 1,
          },
        ]}
      >
        <Icon name="compass" color={colors.onAction} size={19} />
        <Text style={{ ...typography.label, flex: 1, color: colors.onAction }}>
          Explore options
        </Text>
      </Pressable>
    </View>
  );
}
