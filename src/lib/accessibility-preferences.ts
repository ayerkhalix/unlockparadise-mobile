import { useEffect, useState } from "react";
import { AccessibilityInfo, Platform } from "react-native";

export function useAccessibilityPreferences() {
  const [reduceMotion, setReduceMotion] = useState<boolean>();
  const [screenReader, setScreenReader] = useState(false);
  useEffect(() => {
    let current = true;
    let motionChanged = false;
    let readerChanged = false;
    const motion = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (value) => {
        motionChanged = true;
        setReduceMotion(value);
      },
    );
    // Browsers cannot report screen reader status. React Native Web's stub
    // always returns true, so expose the same Help links to all web visitors.
    const reader =
      Platform.OS === "web"
        ? undefined
        : AccessibilityInfo.addEventListener("screenReaderChanged", (value) => {
            readerChanged = true;
            setScreenReader(value);
          });
    void AccessibilityInfo.isReduceMotionEnabled().then(
      (value) => {
        if (current && !motionChanged) setReduceMotion(value);
      },
      () => {
        if (current && !motionChanged) setReduceMotion(true);
      },
    );
    if (reader)
      void AccessibilityInfo.isScreenReaderEnabled()
        .then((value) => {
          if (current && !readerChanged) setScreenReader(value);
        })
        .catch(() => {});
    return () => {
      current = false;
      motion.remove();
      reader?.remove();
    };
  }, []);
  return { reduceMotion, screenReader };
}
