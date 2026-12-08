import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyLink,
  emptyWelcome,
  lastWelcomeSlide,
  welcomeSlides,
  type WelcomeRecord,
} from "../src/lib/startup/intent";
import {
  createWelcomeStore,
  nextWelcome,
  welcomePending,
} from "../src/lib/startup/welcome-state";
import {
  createTutorialController,
  nextTutorialStep,
} from "../src/lib/tutorial/controller";
import { tipPlacement, visibleTarget } from "../src/lib/tutorial/placement";

function memory() {
  const values = new Map<string, string>();
  return {
    values,
    async getItem(key: string) {
      return values.get(key) ?? null;
    },
    async setItem(key: string, value: string) {
      values.set(key, value);
    },
  };
}

test("welcome preserves committed slide, ignores stale taps, and keeps replay out of durable state", async () => {
  const storage = memory();
  let welcome = createWelcomeStore(storage);
  await welcome.load();
  assert.equal(welcome.getSnapshot().record, emptyWelcome);
  welcome.enter();
  welcome.advance(0, "continue");
  welcome.advance(0, "continue");
  await new Promise<void>((resolve) => setImmediate(resolve));
  welcome = createWelcomeStore(storage);
  await welcome.load();
  assert.deepEqual(welcome.getSnapshot().record, {
    version: 1,
    state: "in-progress",
    slide: 1,
  });
  welcome.advance(1, "previous");
  welcome.advance(0, "continue");
  welcome.advance(1, "continue");
  for (const slide of welcomeSlides.slice(2, -1))
    welcome.advance(slide, "continue");
  assert.equal(welcome.getSnapshot().record?.slide, lastWelcomeSlide);
  assert.equal(welcome.getSnapshot().entryOffered, false);
  welcome.advance(lastWelcomeSlide, "continue");
  assert.equal(welcome.getSnapshot().entryOffered, true);
  assert.equal(welcome.dismissEntry(), true);
  assert.equal(welcome.dismissEntry(), false);
  welcome.beginReplay();
  welcome.defer();
  await new Promise<void>((resolve) => setImmediate(resolve));
  const reopened = createWelcomeStore(storage);
  await reopened.load();
  assert.deepEqual(reopened.getSnapshot().record, {
    version: 1,
    state: "completed",
    slide: lastWelcomeSlide,
  });
  assert.equal(welcome.getSnapshot().replay, false);
  assert.equal(reopened.getSnapshot().entryOffered, false);
});

test("all slides can skip, first Back exits, and a failed write cannot keep the tour open", async () => {
  for (const slide of welcomeSlides) {
    const original: WelcomeRecord = {
      ...emptyWelcome,
      state: "in-progress",
      slide,
    };
    assert.deepEqual(nextWelcome(original, "skip"), {
      ...original,
      state: "skipped",
    });
  }
  assert.equal(nextWelcome(emptyWelcome, "previous").state, "skipped");
  const store = createWelcomeStore({
    getItem: async () => null,
    setItem: async () => {
      throw Error("offline storage");
    },
  });
  await store.load();
  store.advance(0, "skip");
  assert.equal(welcomePending(store.getSnapshot().record), false);
  assert.equal(store.getSnapshot().entryOffered, false);
});

test("an incoming app link closes the optional account screen and preserves tour completion", async () => {
  const store = createWelcomeStore(memory());
  await store.load();
  for (const slide of welcomeSlides) store.advance(slide, "continue");
  assert.equal(store.getSnapshot().entryOffered, true);
  store.defer("/destinations");
  assert.equal(store.getSnapshot().entryOffered, false);
  assert.equal(store.getSnapshot().record?.state, "completed");
  assert.equal(store.takePendingRoute("/destinations"), true);
});

test("recognized links bypass eligibility during hydration and invalid storage falls open", async () => {
  const target = classifyLink(
    "unlockparadise://trip/73e6bdcb-05d3-4457-b95e-2ef4aa10d901/?code=secret",
  );
  assert.deepEqual(target, {
    kind: "trips",
    route: "/trip/73e6bdcb-05d3-4457-b95e-2ef4aa10d901",
  });
  assert.equal(classifyLink("unlockparadise://trip/not-a-trip").kind, "map");
  const storage = memory();
  const welcome = createWelcomeStore(storage);
  welcome.defer(target.route);
  await welcome.load();
  assert.deepEqual(welcome.getSnapshot().record, {
    version: 1,
    state: "deferred-by-link",
    slide: 0,
  });
  assert.equal(welcome.takePendingRoute(target.route), true);
  assert.equal(welcome.takePendingRoute(target.route), false);
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.ok(!storage.values.get("upd.welcome.v1")?.includes("73e6bdcb"));
  await storage.setItem("upd.welcome.v1", "{ malformed");
  const corrupt = createWelcomeStore(storage);
  await corrupt.load();
  assert.equal(welcomePending(corrupt.getSnapshot().record), false);
  const timedOut = createWelcomeStore(
    { ...storage, getItem: () => new Promise(() => {}) },
    8,
  );
  await timedOut.load();
  assert.equal(timedOut.getSnapshot().ready, true);
  assert.equal(timedOut.getSnapshot().record, undefined);
});

test("only eligible targets advance and independent guides survive pause, skip, and replay", async () => {
  const store = memory();
  const map = {
    id: "map",
    steps: [
      { key: "area", title: "", text: "" },
      { key: "marker", title: "", text: "" },
    ],
  } as const;
  const planner = {
    id: "planner",
    steps: [{ key: "time", title: "", text: "" }],
  } as const;
  const tips = createTutorialController(map, store);
  const other = createTutorialController(planner, store);
  await Promise.all([tips.load(), other.load()]);
  assert.equal(
    nextTutorialStep(map, [], new Set(["marker"] as const))?.key,
    "marker",
  );
  assert.equal(
    nextTutorialStep(map, ["area"], new Set(["area"] as const)),
    undefined,
  );
  tips.start();
  tips.acknowledge("area");
  tips.pause();
  tips.acknowledge("marker");
  assert.deepEqual(tips.getSnapshot().progress.seen, ["area"]);
  tips.start();
  tips.skip();
  tips.start();
  assert.equal(tips.getSnapshot().session, undefined);
  assert.equal(other.getSnapshot().progress.state, "in-progress");
  tips.requestReplay();
  tips.start(true);
  tips.acknowledge("area");
  tips.acknowledge("marker");
  assert.equal(tips.getSnapshot().progress.state, "skipped");
  assert.equal(tips.getSnapshot().session, undefined);
  assert.equal(tips.getSnapshot().replayRequested, false);
});

test("clipped targets are deferred and visible tips fit inside space without covering a control", () => {
  const space = { x: 20, y: 90, width: 350, height: 440 };
  const dockControl = { x: 28, y: 575, width: 96, height: 48 };
  const marker = { x: 310, y: 95, width: 30, height: 30 };
  assert.equal(visibleTarget({ ...marker, y: 87 }, space), false);
  assert.equal(visibleTarget(marker, space), true);
  assert.deepEqual(tipPlacement(dockControl, space, 290, 110, 8), {
    left: 20,
    top: 420,
  });
  assert.deepEqual(tipPlacement(marker, space, 290, 110, 8), {
    left: 80,
    top: 133,
  });
  assert.equal(
    tipPlacement(marker, { ...space, height: 70 }, 290, 110, 8),
    undefined,
  );
});
