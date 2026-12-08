import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { createApiClient } from "../src/lib/api/client";
import { readWebsiteDocument } from "../src/lib/website-content";
import snapshots from "../src/lib/website-content.snapshot.json";

test("in-app policy content preserves the article and skips the website shell", () => {
  const page = readWebsiteDocument(
    '<header>Site navigation</header><main><article class="upd-legal">' +
      '<header><h1>Privacy Policy</h1><p class="upd-legal__updated">Last updated today.</p></header>' +
      '<nav>Website policy menu</nav><div class="upd-legal__doc">' +
      '<h2>Your account</h2><p>Read our <a href="/terms/">terms</a>.</p>' +
      "<ul><li><strong>Data</strong> stays private.</li></ul></div></article></main>" +
      "<aside>Cookies &amp; privacy</aside><footer>Site footer</footer>",
    "/privacy-policy/",
  );
  assert.equal(page.title, "Privacy Policy");
  assert.equal(page.updated, "Last updated today.");
  assert.deepEqual(
    page.blocks.map(({ kind }) => kind),
    ["heading", "paragraph", "bullet"],
  );
  assert.match(JSON.stringify(page), /"href":"\/terms\/"/);
  assert.match(JSON.stringify(page), /"text":"Data","strong":true/);
  assert.doesNotMatch(
    JSON.stringify(page),
    /navigation|Website policy menu|Cookies & privacy|Site footer/,
  );
});

test("in-app support uses the public contact endpoint without an account", async () => {
  const baseUrl = "https://api.example.com";
  const payload = {
    name: "Traveler",
    email: "traveler@example.test",
    message: "An example inquiry.",
    topic: "Inquiry",
  } as const;
  const api = createApiClient({
    baseUrl,
    getToken: async () =>
      assert.fail("Public support must omit account credentials"),
    fetcher: async (url, request) => {
      assert.equal(url, baseUrl + "/api/v1/contact/");
      assert.equal(request?.method, "POST");
      assert.equal(request.credentials, "omit");
      assert.equal(new Headers(request.headers).get("Origin"), baseUrl);
      assert.deepEqual(JSON.parse(String(request.body)), payload);
      return Response.json(
        { message: "Your message has been received." },
        { status: 201 },
      );
    },
  });
  const receipt = await api.sendSupportMessage(
    z.object({ message: z.string() }),
    payload,
  );
  assert.equal(receipt.message, "Your message has been received.");
});

test("terms and privacy retain their own content even when the server returns the wrong article", () => {
  const terms =
    '<article class="upd-legal"><h1>Terms of Service</h1>' +
    '<div class="upd-legal__doc"><h2>What the service is</h2><p>Using the service.</p></div></article>';
  const privacy =
    '<article class="upd-legal"><h1>Privacy Policy</h1>' +
    '<div class="upd-legal__doc"><h2>What we collect</h2><p>Personal information.</p></div></article>';

  assert.equal(readWebsiteDocument(terms, "/terms/").title, "Terms of Service");
  assert.equal(
    readWebsiteDocument(privacy, "/privacy-policy/").title,
    "Privacy Policy",
  );
  assert.throws(
    () => readWebsiteDocument(terms, "/privacy-policy/"),
    /requested policy/,
  );
  assert.throws(
    () => readWebsiteDocument(privacy, "/terms/"),
    /requested policy/,
  );
  assert.match(
    JSON.stringify(snapshots["/terms/"].blocks),
    /What the service is/,
  );
  assert.match(
    JSON.stringify(snapshots["/privacy-policy/"].blocks),
    /What we collect/,
  );
});
