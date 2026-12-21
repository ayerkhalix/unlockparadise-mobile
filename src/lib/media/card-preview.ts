// Only mounted cards advertise a preview. Keys identify one exact photo and
// include the verified owner for account media. No bytes or signed links here.
export function createCardPreviews() {
  type Entry = { cacheKey: string };
  const mounted = new Map<string, Set<Entry>>();
  return {
    show(frame: string, cacheKey: string) {
      const entry = { cacheKey };
      const entries = mounted.get(frame) ?? new Set<Entry>();
      mounted.set(frame, entries);
      entries.add(entry);
      return () => {
        entries.delete(entry);
        if (!entries.size) mounted.delete(frame);
      };
    },
    key(frame: string) {
      return mounted.get(frame)?.values().next().value?.cacheKey;
    },
  };
}
