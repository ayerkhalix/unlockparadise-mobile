import {
  Easing,
  FadeIn,
  FadeOut,
  Keyframe,
  ReduceMotion,
} from "react-native-reanimated";

const settle = Easing.bezier(0.16, 1, 0.3, 1);

export const sceneEnter = FadeIn.duration(305)
  .delay(24)
  .easing(settle)
  .reduceMotion(ReduceMotion.System);

export const sceneExit = FadeOut.duration(250)
  .easing(Easing.inOut(Easing.quad))
  .reduceMotion(ReduceMotion.System);

export const titleEnter = arrival(100, 385, 10);
export const captionEnter = arrival(145, 385, 7);
export const tileEnter = [
  arrival(44, 405, 12, 0.975),
  arrival(79, 405, 12, 0.975),
  arrival(114, 405, 12, 0.975),
  arrival(149, 405, 12, 0.975),
  arrival(184, 405, 12, 0.975),
  arrival(219, 405, 12, 0.975),
] as const;
export const stopEnter = [
  arrival(95, 370, 18),
  arrival(163, 370, 18),
  arrival(231, 370, 18),
] as const;
export const mapEnter = arrival(65, 665, 10, 1.045);
export const trophyEnter = arrival(235, 465, 18, 0.94);
export const visitEnter = arrival(950, 450, 10, 0.98);
export const podiumEnter = [
  arrival(150, 390, 19),
  arrival(75, 415, 24),
  arrival(195, 395, 15),
] as const;

export const pinEnter = [180, 355, 530, 705, 880].map((delay) =>
  new Keyframe({
    0: { opacity: 0, transform: [{ translateY: 6 }, { scale: 0.88 }] },
    68: {
      opacity: 1,
      transform: [{ translateY: 0 }, { scale: 1.045 }],
      easing: Easing.out(Easing.cubic),
    },
    100: {
      opacity: 1,
      transform: [{ translateY: 0 }, { scale: 1 }],
      easing: Easing.out(Easing.cubic),
    },
  })
    .delay(delay)
    .duration(385)
    .reduceMotion(ReduceMotion.System),
);

function arrival(delay: number, duration: number, lift: number, scale = 1) {
  return new Keyframe({
    0: { opacity: 0, transform: [{ translateY: lift }, { scale }] },
    100: {
      opacity: 1,
      transform: [{ translateY: 0 }, { scale: 1 }],
      easing: Easing.out(Easing.cubic),
    },
  })
    .delay(delay)
    .duration(duration)
    .reduceMotion(ReduceMotion.System);
}
