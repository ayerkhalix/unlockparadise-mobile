import { Share } from "react-native";
import type { Trip } from "@/lib/api/trips";
import { itineraryDocument, itineraryPrintHtml } from "./model";

export async function exportTrip(trip: Trip, signal: AbortSignal) {
  const content = itineraryDocument(trip);
  const modules = await Promise.all([
    import("expo-print"),
    import("expo-sharing"),
  ]).catch(() => null);
  if (signal.aborted) return;
  if (!modules || !(await modules[1].isAvailableAsync())) {
    if (!signal.aborted)
      await Share.share({ title: trip.title, message: content });
    return;
  }
  const [{ printToFileAsync }, sharing] = modules;
  const { uri } = await printToFileAsync({
    html: itineraryPrintHtml(content),
  });
  const { File } = await import("expo-file-system");
  try {
    if (!signal.aborted)
      await sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        UTI: "com.adobe.pdf",
        dialogTitle: "Export itinerary",
      });
  } finally {
    try {
      new File(uri).delete();
    } catch {
      /* The system can remove a consumed cache file. */
    }
  }
}
