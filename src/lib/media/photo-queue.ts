// Only speculative work is queued. On-screen Image components always load directly.
export function createPhotoQueue(
  load: (url: string, active: () => boolean) => Promise<unknown>,
  concurrency = 2,
  capacity = 16,
) {
  type Job = {
    interested: Set<() => boolean>;
    done: Promise<void>;
    finish: () => void;
  };
  const waiting = new Map<string, Job>();
  const running = new Map<string, Job>();
  function start() {
    while (running.size < concurrency && waiting.size) {
      const [url, job] = waiting.entries().next().value!;
      waiting.delete(url);
      const active = () => [...job.interested].some((check) => check());
      if (!active()) {
        job.finish();
        continue;
      }
      running.set(url, job);
      void load(url, active)
        .catch(() => {})
        .finally(() => {
          running.delete(url);
          job.finish();
          start();
        });
    }
  }
  return (url: string, active: () => boolean) => {
    if (!active()) return Promise.resolve();
    const existing = running.get(url) ?? waiting.get(url);
    if (existing) {
      existing.interested.add(active);
      return existing.done;
    }
    if (waiting.size >= capacity) {
      const [oldest, job] = waiting.entries().next().value!;
      waiting.delete(oldest);
      job.finish();
    }
    let finish!: () => void;
    const done = new Promise<void>((resolve) => {
      finish = resolve;
    });
    waiting.set(url, { interested: new Set([active]), done, finish });
    start();
    return done;
  };
}

export function galleryWindow<T>(photos: readonly T[], current: number) {
  // Keep the request key stable through a swipe, including at page boundaries.
  const start = Math.floor(Math.max(0, current) / 8) * 8;
  return photos.slice(Math.max(0, start - 2), start + 10);
}

// Cards mounted together share one small signing request. Scrolling back
// into the same group reuses its query without signing the whole catalog.
export function coverWindow<T>(places: readonly T[], index: number) {
  const start = Math.floor(Math.max(0, index) / 6) * 6;
  return places.slice(start, start + 6);
}
