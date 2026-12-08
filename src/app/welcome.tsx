import { WelcomeScreen } from "@/features/welcome/welcome-screen";
import { WelcomeEntry } from "@/features/welcome/welcome-entry";
import { useWelcome } from "@/lib/startup/welcome-store";

import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";

const entryFade = FadeIn.duration(270).reduceMotion(ReduceMotion.System);

export default function Welcome() {
  return useWelcome().entryOffered ? (
    <Animated.View entering={entryFade} style={{ flex: 1 }}>
      <WelcomeEntry />
    </Animated.View>
  ) : (
    <WelcomeScreen />
  );
}
