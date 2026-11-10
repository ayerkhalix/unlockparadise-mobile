import { Text, type TextProps } from "react-native";
import { useAppTheme } from "@/theme";

const sizes = {
  display: { fontSize: 34, lineHeight: 39, letterSpacing: -0.9 },
  title: { fontSize: 27, lineHeight: 32, letterSpacing: -0.55 },
  section: { fontSize: 22, lineHeight: 27, letterSpacing: -0.35 },
  card: { fontSize: 18, lineHeight: 22, letterSpacing: -0.2 },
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
  const { colors, editorial } = useAppTheme();
  return (
    <Text
      {...props}
      style={[
        sizes[size],
        { fontFamily: editorial, color: color ?? colors.text },
        style,
      ]}
    />
  );
}
