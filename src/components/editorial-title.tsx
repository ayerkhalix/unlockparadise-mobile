import { Text, type TextProps } from "react-native";
import { useAppTheme } from "@/theme";

const sizes = {
  display: { fontSize: 32, lineHeight: 38, letterSpacing: -0.65 },
  title: { fontSize: 26, lineHeight: 32, letterSpacing: -0.45 },
  section: { fontSize: 22, lineHeight: 27, letterSpacing: -0.35 },
  card: { fontSize: 18, lineHeight: 22, letterSpacing: -0.2 },
  item: { fontSize: 16, lineHeight: 20, letterSpacing: -0.1 },
} as const;

export function EditorialTitle({
  size = "title",
  color,
  style,
  ...props
}: TextProps & {
  size?: keyof typeof sizes;
  color?: string;
}) {
  const { colors, typography } = useAppTheme();
  return (
    <Text
      {...props}
      style={[
        sizes[size],
        typography.heading,
        { color: color ?? colors.text },
        style,
      ]}
    />
  );
}
