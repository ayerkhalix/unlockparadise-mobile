import { SymbolView } from "expo-symbols";
import type { SymbolViewProps } from "expo-symbols";
import { Platform, useWindowDimensions } from "react-native";
import { useAppTheme } from "@/theme";
const names = {
  search: { ios: "magnifyingglass", android: "search" },
  close: { ios: "xmark", android: "close" },
  location: { ios: "location", android: "my_location" },
  map: { ios: "map", android: "map" },
  list: { ios: "list.bullet", android: "format_list_bulleted" },
  chevron: { ios: "chevron.right", android: "chevron_right" },
  lock: { ios: "lock", android: "lock" },
  trips: { ios: "calendar", android: "calendar_month" },
  saved: { ios: "bookmark", android: "bookmark" },
  person: { ios: "person.crop.circle", android: "account_circle" },
} satisfies Record<string, SymbolViewProps["name"]>;
export function Icon({
  name,
  color,
  size = 24,
}: {
  name: keyof typeof names;
  color?: string;
  size?: number;
}) {
  const { colors } = useAppTheme();
  const { fontScale } = useWindowDimensions();
  // Android SymbolView draws a font glyph inside a fixed-size view.
  const frame = Platform.OS === "android" ? size * fontScale : size;
  return (
    <SymbolView
      name={names[name]}
      size={size}
      style={{ width: frame, height: frame }}
      tintColor={color || colors.text}
      accessible={false}
    />
  );
}
