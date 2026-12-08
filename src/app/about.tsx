import { Image } from "expo-image";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PhotoShade } from "@/components/photo-shade";
import { RoundAction } from "@/components/round-action";
import { useWebsitePage } from "@/features/profile/website-document";
import { config } from "@/lib/api/config";
import type { PublicDocument } from "@/lib/website-content";
import { useAppTheme } from "@/theme";

const sea = "#11202a";
const bodyInk = "#d8e4e8";
const readingWidth = 576;
const heroFade =
  "linear-gradient(180deg, rgba(8,16,20,.42) 0%, rgba(8,16,20,.18) 38%, rgba(17,32,42,.35) 72%, rgba(17,32,42,.88) 92%, #11202a 100%)";
const shoreFade =
  "linear-gradient(180deg, #11202a 0%, rgba(17,32,42,0) 12%, rgba(17,32,42,0) 82%, #11202a 100%)";
const riverFade =
  "linear-gradient(180deg, #11202a 0%, rgba(17,32,42,0) 15%, rgba(17,32,42,0) 85%, #11202a 100%)";
const bangka = require("../../assets/about/bangka.jpg");
const shoreline = require("../../assets/about/shoreline.jpg");
const river = require("../../assets/about/river.jpg");

type Block = PublicDocument["blocks"][number];

function aboutPhoto(value: string): number | string | undefined {
  if (value.includes("IMG_3294-scaled.jpg")) return bangka;
  if (value.includes("IMG_5678.jpg")) return shoreline;
  if (value.includes("IMG_1967-scaled.jpg")) return river;
  try {
    const url = new URL(value, config.apiBaseUrl);
    if (url.origin === config.apiBaseUrl && !url.username && !url.password)
      return url.href;
  } catch {
    // Keep the article readable if a new image URL is malformed.
  }
}

const clamp = (value: number, minimum: number, maximum: number) =>
  Math.max(minimum, Math.min(value, maximum));

export default function About() {
  const { top, bottom, left } = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const { typography } = useAppTheme();
  const page = useWebsitePage("/about/");
  const hero = page.blocks[0]?.kind === "photo" ? page.blocks[0] : undefined;
  const heroSource = (hero && aboutPhoto(hero.source)) ?? bangka;
  const blocks = hero ? page.blocks.slice(1) : page.blocks;
  const wide = width >= 768;
  const gutter = wide ? 32 : 24;
  const bodySize = wide ? 18 : 17;
  const headingSize = clamp(width * 0.05, 21.6, 28);
  const heroTitleSize = wide ? clamp(width * 0.09, 32, 56) : 28;
  const ledeSize = wide ? clamp(width * 0.042, 16.8, 21.6) : 16;
  const codaSize = bodySize * 1.5;
  const bandGap = 52.5;

  function spaceAfter(block?: Block) {
    if (block?.kind === "photo") return bandGap;
    if (block?.kind === "heading") return headingSize * 1.2;
    return block?.kind === "paragraph" ? bodySize * 1.5 : 0;
  }

  return (
    <View style={styles.page}>
      <StatusBar style="light" />
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: bottom }}
      >
        <View
          style={{
            minHeight: height * (wide ? 0.92 : 0.7),
            paddingTop: wide ? height * 0.16 : 100,
            paddingHorizontal: wide ? 24 : 16,
            paddingBottom: 24,
            alignItems: "center",
            overflow: "hidden",
          }}
        >
          <Image
            source={heroSource}
            cachePolicy={typeof heroSource === "number" ? "memory" : "disk"}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition={{
              left: "50%",
              top: width >= 1200 ? "48%" : "42%",
            }}
            accessibilityLabel={hero?.label}
            accessible={!!hero?.label}
            priority="high"
          />
          <PhotoShade gradient={heroFade} />
          <View
            style={{
              width: "100%",
              maxWidth: wide ? 370 : 292,
              alignItems: "center",
            }}
          >
            <Image
              source={require("../../assets/brand/app-icon-foreground.png")}
              cachePolicy="memory"
              contentFit="contain"
              accessible={false}
              style={{ position: "absolute", top: -67, width: 62, height: 62 }}
            />
            <Text
              accessibilityRole="header"
              style={{
                ...typography.heading,
                fontSize: heroTitleSize,
                lineHeight: heroTitleSize * 1.2,
                letterSpacing: 2,
                color: "#fff",
                textAlign: "center",
                marginBottom: heroTitleSize * 0.5,
                textShadowColor: "rgba(0,0,0,.45)",
                textShadowOffset: { width: 0, height: 2 },
                textShadowRadius: 16,
              }}
            >
              {page.title}
            </Text>
            {!!page.introduction && (
              <Text
                style={{
                  ...typography.body,
                  fontSize: ledeSize,
                  lineHeight: ledeSize * (wide ? 1.6 : 1.55),
                  color: "#eaf2f5",
                  textAlign: "center",
                  textShadowColor: "rgba(0,0,0,.5)",
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 12,
                }}
              >
                {page.introduction}
              </Text>
            )}
          </View>
        </View>
        <View
          style={{
            width: "100%",
            maxWidth: readingWidth + gutter * 2,
            alignSelf: "center",
            paddingHorizontal: gutter,
            paddingTop: height * (wide ? 0.12 : 0.08),
          }}
        >
          {blocks.map((block, index) => {
            const previousGap = spaceAfter(blocks[index - 1]);
            if (block.kind === "photo") {
              const source = aboutPhoto(block.source);
              if (!source) return null;
              const shore = source === shoreline;
              return (
                <View
                  key={index}
                  style={{
                    alignSelf: "center",
                    width: shore || wide ? "100%" : width,
                    aspectRatio: shore ? 1290 / 1680 : 3 / 4,
                    marginTop: Math.max(previousGap, bandGap),
                    overflow: "hidden",
                  }}
                >
                  <Image
                    source={source}
                    cachePolicy={typeof source === "number" ? "memory" : "disk"}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    contentPosition={shore ? "bottom" : "center"}
                    accessibilityLabel={block.label}
                    accessible={!!block.label}
                  />
                  <PhotoShade gradient={shore ? shoreFade : riverFade} />
                </View>
              );
            }
            const heading = block.kind === "heading";
            const closing = block.kind === "coda";
            return (
              <Text
                key={index}
                accessibilityRole={heading ? "header" : undefined}
                textBreakStrategy="simple"
                style={[
                  {
                    ...typography.body,
                    color: bodyInk,
                    fontSize: bodySize,
                    lineHeight: bodySize * 1.75,
                    marginTop: previousGap,
                  },
                  heading && {
                    ...typography.heading,
                    color: "#fff",
                    fontSize: headingSize,
                    lineHeight: headingSize * 1.3,
                    letterSpacing: 2,
                    marginTop: Math.max(previousGap, headingSize * 3),
                    paddingBottom: headingSize * 0.6,
                    borderBottomColor: "rgba(123,196,168,.3)",
                    borderBottomWidth: 1,
                  },
                  closing && {
                    ...typography.bodyEmphasis,
                    color: "#fff",
                    fontSize: codaSize,
                    lineHeight: codaSize * 1.3,
                    letterSpacing: wide ? 3 : 2,
                    textAlign: "center",
                    marginTop: Math.max(previousGap, codaSize * 2.25),
                    paddingBottom: height * 0.18,
                  },
                ]}
              >
                {block.content.map(({ text }) => text).join("")}
              </Text>
            );
          })}
        </View>
      </ScrollView>
      <RoundAction
        icon="back"
        label="Go back"
        color="#fff"
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/")
        }
        style={{
          position: "absolute",
          top: top + 4,
          left: left + 8,
          backgroundColor: "rgba(8,16,20,.38)",
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: sea },
});
