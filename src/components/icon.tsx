import { SymbolView } from "expo-symbols";
import type { SymbolViewProps } from "expo-symbols";
import { Platform, useWindowDimensions } from "react-native";
import { useAppTheme } from "@/theme";
const names = {
  search: { ios: "magnifyingglass", android: "search" },
  settings: { ios: "gearshape", android: "settings" },
  close: { ios: "xmark", android: "close" },
  location: { ios: "location", android: "my_location" },
  map: { ios: "map", android: "map" },
  list: { ios: "list.bullet", android: "format_list_bulleted" },
  chevron: { ios: "chevron.right", android: "chevron_right" },
  lock: { ios: "lock", android: "lock" },
  trips: { ios: "calendar", android: "calendar_month" },
  saved: { ios: "bookmark", android: "bookmark_border" },
  savedFilled: { ios: "bookmark.fill", android: "bookmark" },
  star: { ios: "star", android: "star_border" },
  starFilled: { ios: "star.fill", android: "star" },
  person: { ios: "person.crop.circle", android: "account_circle" },
  arrow: { ios: "arrow.right", android: "arrow_forward" },
  back: { ios: "chevron.left", android: "chevron_left" },
  down: { ios: "chevron.down", android: "expand_more" },
  compass: { ios: "safari", android: "explore" },
  pin: { ios: "mappin", android: "location_on" },
  beach: { ios: "beach.umbrella", android: "beach_access" },
  islands: { ios: "sailboat", android: "sailing" },
  waterfall: { ios: "drop", android: "water_drop" },
  hike: { ios: "mountain.2", android: "landscape" },
  coffee: { ios: "cup.and.saucer", android: "coffee" },
  food: { ios: "fork.knife", android: "restaurant" },
  river: { ios: "water.waves", android: "waves" },
  photos: { ios: "photo.on.rectangle", android: "photo_library" },
  camera: { ios: "camera", android: "photo_camera" },
  clock: { ios: "clock", android: "schedule" },
  transport: { ios: "car", android: "directions_car" },
  difficulty: { ios: "chart.bar.xaxis", android: "signal_cellular_alt" },
  fare: { ios: "ticket", android: "confirmation_number" },
  external: { ios: "arrow.up.right", android: "open_in_new" },
  info: { ios: "info.circle", android: "info_outline" },
  edit: { ios: "pencil", android: "edit" },
  check: { ios: "checkmark", android: "check" },
  add: { ios: "plus", android: "add" },
  trash: { ios: "trash", android: "delete_outline" },
  more: { ios: "ellipsis", android: "more_horiz" },
  share: { ios: "square.and.arrow.up", android: "share" },
  heart: { ios: "heart", android: "favorite_border" },
  heartFilled: { ios: "heart.fill", android: "favorite" },
} satisfies Record<string, SymbolViewProps["name"]>;
export type IconName = keyof typeof names;
export function Icon({
  name,
  color,
  size = 24,
}: {
  name: IconName;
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
