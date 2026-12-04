import type { TextStyle } from "react-native";

export const webTypefaceAssets = {
  UnlockOutfitSemibold: require("../../assets/typography/Outfit-Semibold.ttf"),
  UnlockOpenSansRegular: require("../../assets/typography/OpenSans-Regular.ttf"),
  UnlockOpenSansSemibold: require("../../assets/typography/OpenSans-Semibold.ttf"),
  UnlockOpenSansBold: require("../../assets/typography/OpenSans-Bold.ttf"),
  UnlockQuicksandMedium: require("../../assets/typography/Quicksand-Medium.ttf"),
  UnlockSatisfyRegular: require("../../assets/typography/Satisfy-Regular.ttf"),
  UnlockBarlowCondensedSemibold: require("../../assets/typography/BarlowCondensed-Semibold.ttf"),
  UnlockCormorantGaramondSemibold: require("../../assets/typography/CormorantGaramond-Semibold.ttf"),
};

export const travelerTypefaces = {
  script: "UnlockSatisfyRegular",
  alpine: "UnlockBarlowCondensedSemibold",
  heritage: "UnlockCormorantGaramondSemibold",
} satisfies Record<string, keyof typeof webTypefaceAssets>;

function makeTypography(loaded: boolean) {
  const face = (
    fontFamily: keyof typeof webTypefaceAssets,
    fallbackWeight: TextStyle["fontWeight"] = "normal",
  ): Pick<TextStyle, "fontFamily" | "fontWeight"> =>
    loaded ? { fontFamily } : { fontWeight: fallbackWeight };

  const heading = face("UnlockOutfitSemibold", "600");
  const regular = face("UnlockOpenSansRegular");
  const semibold = face("UnlockOpenSansSemibold", "600");
  const bold = face("UnlockOpenSansBold", "700");
  return {
    heading,
    wordmark: {
      ...face("UnlockQuicksandMedium", "500"),
      fontSize: 18,
      lineHeight: 27,
    },
    title: { ...heading, fontSize: 28, lineHeight: 34 },
    section: { ...heading, fontSize: 21, lineHeight: 28 },
    body: { ...regular, fontSize: 16, lineHeight: 24 },
    bodyEmphasis: { ...semibold, fontSize: 16, lineHeight: 24 },
    bodyStrong: { ...bold, fontSize: 16, lineHeight: 24 },
    label: { ...semibold, fontSize: 14, lineHeight: 20 },
    labelStrong: { ...bold, fontSize: 14, lineHeight: 20 },
    caption: { ...regular, fontSize: 13, lineHeight: 19 },
    captionStrong: { ...bold, fontSize: 13, lineHeight: 19 },
  };
}

export const platformTypography = makeTypography(false);
export const webTypography = makeTypography(true);
