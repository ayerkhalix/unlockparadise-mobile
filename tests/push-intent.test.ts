import assert from "node:assert/strict";
import { test } from "node:test";
import { readPushIntent } from "../src/features/notifications/push-intent";

const owner = "00000000-0000-4000-8000-000000000001";
const target = "00000000-0000-4000-8000-000000000002";
const now = Date.parse("2026-12-06T04:05:00Z");
const common = {
  owner,
  delivery_id: target,
  expires_at: "2026-12-06T04:12:00+00:00",
};

test("push taps accept owned trip targets and valid Browse filters only", () => {
  assert.equal(
    readPushIntent(
      { ...common, type: "trip", trip_id: target, day_id: target },
      now,
    )?.type,
    "trip",
  );
  assert.equal(
    readPushIntent(
      { ...common, type: "browse", area: "el-nido", category: "beaches" },
      now,
    )?.type,
    "browse",
  );
  const notice = readPushIntent(
    { ...common, type: "browse", place_id: target, area: "el-nido" },
    now,
  );
  assert.equal(notice?.type === "browse" ? notice.place_id : null, target);
  assert.equal(
    readPushIntent(
      { ...common, type: "browse", place_id: "https://example.com" },
      now,
    ),
    null,
  );
  assert.equal(
    readPushIntent(
      { ...common, type: "browse", area: "https://example.com" },
      now,
    ),
    null,
  );
  assert.equal(
    readPushIntent({ ...common, owner: "guest", type: "bucketlist" }, now),
    null,
  );
  assert.equal(
    readPushIntent({ ...common, type: "trip", trip_id: "../profile" }, now),
    null,
  );
  assert.equal(
    readPushIntent(
      { ...common, type: "browse", expires_at: "2026-12-03T04:12:00Z" },
      now,
    ),
    null,
  );
});
