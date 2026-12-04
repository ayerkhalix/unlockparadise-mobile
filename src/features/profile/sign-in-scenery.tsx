import { Image } from "expo-image";
import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, View, type ViewProps } from "react-native";
import { PhotoShade } from "@/components/photo-shade";

const shorePhoto = require("../../../assets/welcome/nagtabon-beach.webp");
const ocean = "#072c3a";
const entryShade = `linear-gradient(180deg, rgba(7,44,58,0.44) 0%, rgba(7,44,58,0.03) 26%, rgba(7,44,58,0.67) 51%, ${ocean} 98%)`;
const formShade = `linear-gradient(180deg, rgba(7,44,58,0.46) 0%, rgba(7,44,58,0.08) 19%, rgba(7,44,58,0.86) 38%, ${ocean} 67%)`;

export function SignInScenery({
  children,
  form = false,
  onAccessibilityEscape,
}: Pick<ViewProps, "children" | "onAccessibilityEscape"> & { form?: boolean }) {
  const focused = useIsFocused();
  return (
    <View style={styles.screen} onAccessibilityEscape={onAccessibilityEscape}>
      {focused && <StatusBar style="light" />}
      <View pointerEvents="none" style={styles.photo}>
        <Image
          accessible={false}
          source={shorePhoto}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition={{ top: "36%", left: "50%" }}
        />
        <PhotoShade gradient={form ? formShade : entryShade} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ocean },
  photo: { position: "absolute", top: 0, left: 0, right: 0, height: "78%" },
});
