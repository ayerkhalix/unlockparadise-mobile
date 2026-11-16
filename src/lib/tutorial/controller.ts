import { readBounded, type TutorialStorage } from "../startup/welcome-state";

export type TutorialStep<Key extends string> = {
  key: Key;
  title: string;
  text: string;
};
export type TutorialGuide<Key extends string> = {
  id: string;
  steps: readonly TutorialStep<Key>[];
};
type Progress<Key extends string> = {
  version: 1;
  state: "in-progress" | "skipped" | "completed";
  seen: Key[];
};

export function nextTutorialStep<Key extends string>(
  guide: TutorialGuide<Key>,
  seen: readonly Key[],
  available: ReadonlySet<Key>,
) {
  return guide.steps.find(
    ({ key }) => !seen.includes(key) && available.has(key),
  );
}

export function createTutorialController<Key extends string>(
  guide: TutorialGuide<Key>,
  storage: TutorialStorage,
) {
  const key = `upd.tips.${guide.id}.v1`;
  const initial: Progress<Key> = { version: 1, state: "in-progress", seen: [] };
  let snapshot: {
    ready: boolean;
    progress: Progress<Key>;
    session?: { replay: boolean; seen: Key[] };
    replayRequested: boolean;
  } = { ready: false, progress: initial, replayRequested: false };
  let reading: Promise<void> | undefined;
  let writing = Promise.resolve();
  const listeners = new Set<() => void>();
  function publish(patch: Partial<typeof snapshot>) {
    snapshot = { ...snapshot, ...patch };
    listeners.forEach((listener) => listener());
  }
  function save(progress: Progress<Key>) {
    writing = writing
      .then(() => storage.setItem(key, JSON.stringify(progress)))
      .catch(() => {});
  }
  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    load() {
      reading ??= readBounded(() => storage.getItem(key), 1200).then((raw) => {
        let progress = initial;
        try {
          const value = JSON.parse(raw ?? "null") as Partial<
            Progress<Key>
          > | null;
          if (
            value?.version === 1 &&
            value.state &&
            ["in-progress", "skipped", "completed"].includes(value.state) &&
            Array.isArray(value.seen)
          ) {
            progress = {
              version: 1,
              state: value.state,
              seen: guide.steps
                .filter((step) => value.seen?.includes(step.key))
                .map((step) => step.key),
            };
          }
        } catch {
          // A malformed local record cannot block help or the map.
        }
        publish({ ready: true, progress });
      });
      return reading;
    },
    requestReplay() {
      publish({ replayRequested: true });
    },
    cancelReplay() {
      if (snapshot.replayRequested) publish({ replayRequested: false });
    },
    start(replay = false) {
      if (
        !snapshot.ready ||
        (!replay && snapshot.progress.state !== "in-progress")
      )
        return;
      publish({
        session: { replay, seen: replay ? [] : snapshot.progress.seen },
        replayRequested: false,
      });
    },
    pause() {
      if (snapshot.session) publish({ session: undefined });
    },
    acknowledge(step: Key) {
      const { session } = snapshot;
      if (
        !session ||
        session.seen.includes(step) ||
        !guide.steps.some(({ key }) => key === step)
      )
        return;
      const seen = [...session.seen, step];
      const done = guide.steps.every(({ key }) => seen.includes(key));
      const progress = {
        ...initial,
        seen,
        state: done ? ("completed" as const) : ("in-progress" as const),
      };
      if (!session.replay) save(progress);
      publish({
        progress: session.replay ? snapshot.progress : progress,
        session: done ? undefined : { ...session, seen },
      });
    },
    skip() {
      if (!snapshot.session) return;
      const progress = snapshot.session.replay
        ? snapshot.progress
        : { ...snapshot.progress, state: "skipped" as const };
      if (!snapshot.session.replay) save(progress);
      publish({ progress, session: undefined });
    },
  };
}
