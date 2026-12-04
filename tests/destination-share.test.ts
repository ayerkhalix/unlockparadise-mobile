import assert from "node:assert/strict";
import { test } from "node:test";
import { destinationSharePayload } from "../src/lib/destination-share";
import { classifyLink } from "../src/lib/startup/intent";

const id = "299aa6ce-6db7-473d-8742-0c672f37d353";
const origin = "https://unlockparadise-staging.vercel.app";
const url = `${origin}/place/${id}/`;

test("native sharing emits only the opaque link and keeps the existing destination intent", () => {
  assert.deepEqual(destinationSharePayload(origin, id, "ios"), { url });
  assert.deepEqual(destinationSharePayload(origin, id, "android"), {
    message: url,
  });
  assert.deepEqual(classifyLink(url), {
    kind: "destination",
    route: `/place/${id}`,
  });
});

test("invalid IDs and non-public origins cannot enter the share sheet", () => {
  assert.throws(() =>
    destinationSharePayload(origin, "destination-name", "android"),
  );
  assert.throws(() => destinationSharePayload("http://localhost", id, "ios"));
});
