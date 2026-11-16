export function confirmStructure() {
  void import("expo-haptics")
    .then((haptics) => haptics.selectionAsync())
    .catch(() => {});
}
