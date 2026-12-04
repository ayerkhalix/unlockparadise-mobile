import assert from "node:assert/strict";
import test from "node:test";
import { getMembershipStatus } from "../src/features/profile/membership-status";
import { membershipsSchema } from "../src/lib/api/account";

const now = Date.parse("2026-11-21T01:00:00.000Z");
const lapsed = {
  status: "lapsed",
  kind: "once",
  paid_through: "2026-11-20T01:00:00.000Z",
  membership_plans: { label: "Billed monthly", months: 1 },
};

test("a lapsed pass displays its confirmed end date, separate from free access", () => {
  const earlier = { ...lapsed, paid_through: "2026-10-20T01:00:00.000Z" };
  const invalidDate = { ...lapsed, paid_through: "unknown" };
  const history = membershipsSchema.parse({
    premium: false,
    data: [earlier, invalidDate, lapsed],
  });
  assert.deepEqual(getMembershipStatus(false, history, now), {
    state: "expired",
    plan: lapsed,
  });
  assert.equal(
    getMembershipStatus(false, { premium: false, data: [] }, now).state,
    "free",
  );
});

test("missing or stale history cannot label a pass free or expired", () => {
  assert.equal(getMembershipStatus(false, undefined, now).state, "unknown");
  assert.equal(
    getMembershipStatus(false, { premium: true, data: [lapsed] }, now).state,
    "unknown",
  );
  assert.deepEqual(
    getMembershipStatus(true, { premium: false, data: [lapsed] }, now),
    { state: "active", plan: undefined },
  );
});

test("an active paid pass retains its actual duration and paid-through date", () => {
  const current = {
    ...lapsed,
    status: "cancelled",
    paid_through: "2026-12-20T01:00:00.000Z",
  };
  const history = membershipsSchema.parse({
    premium: true,
    data: [lapsed, current],
  });
  assert.deepEqual(getMembershipStatus(true, history, now), {
    state: "active",
    plan: current,
  });
});
