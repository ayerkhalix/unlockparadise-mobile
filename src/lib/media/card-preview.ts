// Keys identify one exact photo and include the verified owner for account
// media. No bytes or signed links here. A swipe or screen change unmounts
// adjacent slides before the new screen can ask for its cache keys.
export function createCardPreviews(now = Date.now) {
  type Entry = { cacheKey: string };
  const mounted = new Map<string, Set<Entry>>();
  const recent = new Map<string, Entry & { until: number }>();
  return {
    show(frame: string, cacheKey: string) {
      recent.delete(frame);
      const entry = { cacheKey };
      const entries = mounted.get(frame) ?? new Set<Entry>();
      mounted.set(frame, entries);
      entries.add(entry);
      return () => {
        entries.delete(entry);
        if (entries.size) return;
        mounted.delete(frame);
        if (recent.size >= 16) {
          const oldest = recent.keys().next().value;
          if (oldest !== undefined) recent.delete(oldest);
        }
        recent.set(frame, { cacheKey, until: now() + 30_000 });
      };
    },
    key(frame: string) {
      const live = mounted.get(frame)?.values().next().value;
      if (live) return live.cacheKey;
      const previous = recent.get(frame);
      if (previous && previous.until > now()) return previous.cacheKey;
      recent.delete(frame);
      return undefined;
    },
  };
}
