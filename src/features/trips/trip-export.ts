import { Share } from "react-native";
import type { Trip } from "@/lib/api/trips";
import { itineraryDocument, itineraryPrintHtml } from "./model";

export async function exportTrip(trip: Trip, signal: AbortSignal) {
  const modules = await Promise.all([
    import("expo-print"),
    import("expo-sharing"),
  ]).catch(() => null);
  if (signal.aborted) return;
  if (!modules || !(await modules[1].isAvailableAsync())) {
    if (!signal.aborted)
      await Share.share({
        title: trip.title,
        message: itineraryDocument(trip),
      });
    return;
  }
  const [{ printToFileAsync }, sharing] = modules;
  const { uri } = await printToFileAsync({
    html: itineraryPrintHtml(trip),
  });
  const { Directory, File, Paths } = await import("expo-file-system");
  const temporary = new File(uri);
  const folder = new Directory(
    Paths.cache,
    temporary.name.replace(/\.pdf$/i, ""),
  );
  const name =
    trip.title
      .trim()
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
      .replace(/^[. ]+|[. ]+$/g, "")
      .slice(0, 100) || "Itinerary";
  try {
    if (signal.aborted) return;
    folder.create();
    const named = new File(folder, name + ".pdf");
    temporary.move(named);
    await sharing.shareAsync(named.uri, {
      mimeType: "application/pdf",
      UTI: "com.adobe.pdf",
      dialogTitle: trip.title,
    });
  } finally {
    try {
      if (folder.exists) folder.delete();
      else if (temporary.exists) temporary.delete();
    } catch {
      /* The system can remove a consumed cache file. */
    }
  }
}
