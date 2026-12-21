import assert from "node:assert/strict";
import test from "node:test";
import {
  dismissAccountWelcome,
  pendingAccountWelcome,
  reconcileAccountWelcome,
} from "../src/features/profile/account-welcome-state";

const now = Date.parse("2026-12-11T08:00:00.000Z");
const recent = new Date(now - 60_000).toISOString();
const existing = new Date(now - 48 * 60 * 60 * 1000).toISOString();

test("a new account sees the Explorer welcome once and can celebrate a later upgrade", () => {
  const signup = reconcileAccountWelcome(null, recent, false, now);
  assert.equal(pendingAccountWelcome(signup, false), "explorer");

  const welcomed = dismissAccountWelcome(signup, "explorer");
  assert.equal(
    pendingAccountWelcome(
      reconcileAccountWelcome(welcomed, recent, false, now),
      false,
    ),
    undefined,
  );

  const upgraded = reconcileAccountWelcome(welcomed, recent, true, now);
  assert.equal(pendingAccountWelcome(upgraded, true), "plus");
  assert.equal(
    pendingAccountWelcome(dismissAccountWelcome(upgraded, "plus"), true),
    undefined,
  );
});

test("a verified upgrade before the Explorer welcome takes its place", () => {
  const signup = reconcileAccountWelcome(null, recent, false, now);
  const upgraded = reconcileAccountWelcome(signup, recent, true, now);
  assert.equal(pendingAccountWelcome(upgraded, true), "plus");
  assert.equal(pendingAccountWelcome(upgraded, false), undefined);
});

test("returning members skip the welcome and only a new activation triggers Explorer+", () => {
  const returning = reconcileAccountWelcome(null, existing, false, now);
  assert.equal(pendingAccountWelcome(returning, false), undefined);
  assert.equal(
    pendingAccountWelcome(
      reconcileAccountWelcome(returning, existing, true, now),
      true,
    ),
    "plus",
  );

  const alreadyPremium = reconcileAccountWelcome(null, existing, true, now);
  assert.equal(pendingAccountWelcome(alreadyPremium, true), undefined);
});
