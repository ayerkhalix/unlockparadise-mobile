import { setAudioModeAsync, type AudioPlayer } from "expo-audio";

let audioMode: Promise<boolean> | undefined;

export function prepareUnlockAudio() {
  return (audioMode ??= setAudioModeAsync({
    playsInSilentMode: false,
    interruptionMode: "mixWithOthers",
    allowsRecording: false,
  }).then(
    () => true,
    () => {
      audioMode = undefined;
      return false;
    },
  ));
}

export function playUnlockSound(player: AudioPlayer) {
  try {
    if (player.isLoaded) player.play();
  } catch {
    // Audio interruptions should leave the animation responsive.
  }
}
