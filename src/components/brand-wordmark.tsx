import { Image } from "expo-image";
import { Text, View } from "react-native";
import { useAppTheme } from "@/theme";

const tagline = "THE SIDE OF PALAWAN THEY DON’T TELL YOU";

export function BrandWordmark({
  width,
  color,
  taglineColor = color,
  prominent = false,
  centered = prominent,
  showTagline = true,
}: {
  width: number;
  color: string;
  taglineColor?: string;
  prominent?: boolean;
  centered?: boolean;
  showTagline?: boolean;
}) {
  const { typography } = useAppTheme();
  const size = Math.min(prominent ? 29 : 15.5, width / 11.7);
  const captionSize = Math.min(prominent ? 11 : 9, width / 24);
  const wordmarkStyle = {
    ...typography.heading,
    fontSize: size,
    lineHeight: size * 1.18,
    letterSpacing: size * 0.16,
    includeFontPadding: false,
    color,
  };
  return (
    <View
      accessible
      accessibilityLabel={
        showTagline
          ? "Unlock Paradise. The side of Palawan they don’t tell you."
          : "Unlock Paradise"
      }
      style={{
        flex: centered ? undefined : 1,
        alignItems: centered ? "center" : "flex-start",
        gap: prominent ? 5 : 2,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Text allowFontScaling={false} style={wordmarkStyle}>
          UNL
        </Text>
        <Image
          accessible={false}
          source={require("../../assets/brand/keyhole-o.svg")}
          tintColor={color}
          contentFit="contain"
          style={{
            width: size * 0.728,
            height: size * 0.725,
            marginLeft: size * 0.036,
            marginRight: size * 0.196,
            marginTop: size * 0.035,
          }}
        />
        <Text allowFontScaling={false} style={wordmarkStyle}>
          CK PARADISE
        </Text>
      </View>
      {showTagline && (
        <Text
          numberOfLines={1}
          allowFontScaling={false}
          style={{
            ...typography.label,
            fontSize: captionSize,
            lineHeight: prominent ? 16 : 12,
            letterSpacing: prominent ? 1.1 : 0.45,
            includeFontPadding: false,
            color: taglineColor,
            textAlign: centered ? "center" : "left",
          }}
        >
          {tagline}
        </Text>
      )}
    </View>
  );
}
