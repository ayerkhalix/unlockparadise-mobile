import {
  emptyWelcome,
  lastWelcomeSlide,
  readWelcome,
  type WelcomeRecord,
} from "./intent";

export type TutorialStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};
export type WelcomeAction = "previous" | "continue" | "skip";

export function nextWelcome(
  record: WelcomeRecord,
  action: WelcomeAction,
): WelcomeRecord {
  if (!welcomePending(record)) return record;
  const { slide } = record;
  if (action === "skip" || (action === "previous" && slide === 0))
    return { version: 1, state: "skipped", slide };
  if (action === "continue" && slide === lastWelcomeSlide)
    return { version: 1, state: "completed", slide };
  return {
    version: 1,
    state: "in-progress",
    slide: (slide + (action === "continue" ? 1 : -1)) as WelcomeRecord["slide"],
  };
}

export function welcomePending(record: WelcomeRecord | undefined) {
  return record?.state === "unseen" || record?.state === "in-progress";
}

export async function readBounded<T>(read: () => Promise<T>, timeout: number) {
  let cancelTimer: (() => void) | undefined;
  try {
    return await Promise.race([
      Promise.resolve().then(read),
      new Promise<undefined>((resolve) => {
        const timer = setTimeout(resolve, timeout);
        cancelTimer = () => clearTimeout(timer);
      }),
    ]);
  } catch {
    return undefined;
  } finally {
    cancelTimer?.();
  }
}

export function createWelcomeStore(storage: TutorialStorage, timeout = 1200) {
  const key = "upd.welcome.v1";
  let snapshot: {
    record?: WelcomeRecord;
    ready: boolean;
    replay: boolean;
    entryOffered: boolean;
    pendingRoute?: string;
  } = {
    ready: false,
    replay: false,
    entryOffered: false,
  };
  let linked = false;
  let loadPromise: Promise<void> | undefined;
  let writes = Promise.resolve();
  const listeners = new Set<() => void>();
  const publish = (state: typeof snapshot) => {
    snapshot = state;
    listeners.forEach((listen) => listen());
  };
  function commit(record: WelcomeRecord, entryOffered = false) {
    publish({ ...snapshot, record, entryOffered });
    writes = writes
      .then(() => storage.setItem(key, JSON.stringify(record)))
      .catch(() => {});
  }
  function defer(pendingRoute?: string) {
    linked = true;
    if (snapshot.replay || snapshot.entryOffered || pendingRoute)
      publish({
        ...snapshot,
        replay: false,
        entryOffered: false,
        pendingRoute: pendingRoute ?? snapshot.pendingRoute,
      });
    if (snapshot.record && welcomePending(snapshot.record))
      commit({ ...emptyWelcome, state: "deferred-by-link" });
  }
  return {
    load() {
      loadPromise ??= readBounded(() => storage.getItem(key), timeout).then(
        (raw) => {
          const record = raw === undefined ? undefined : readWelcome(raw);
          publish({ ...snapshot, ready: true, record });
          if (linked) defer();
        },
      );
      return loadPromise;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    enter() {
      if (snapshot.record?.state === "unseen")
        commit({ ...emptyWelcome, state: "in-progress" });
    },
    advance(slide: WelcomeRecord["slide"], action: WelcomeAction) {
      const record = snapshot.record;
      if (!record || !welcomePending(record) || record.slide !== slide) return;
      const next = nextWelcome(record, action);
      commit(next, next.state === "completed");
    },
    dismissEntry() {
      if (!snapshot.entryOffered) return false;
      publish({ ...snapshot, entryOffered: false });
      return true;
    },
    defer,
    takePendingRoute(route: string) {
      if (snapshot.pendingRoute !== route) return false;
      publish({ ...snapshot, pendingRoute: undefined });
      return true;
    },
    beginReplay() {
      if (!snapshot.replay) publish({ ...snapshot, replay: true });
    },
  };
}
