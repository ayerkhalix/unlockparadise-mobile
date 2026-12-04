# Shared backend and feature parity

Source inspected: the existing website's current API handlers, auth/session helpers, repositories, UX contract, RLS documentation, planner schema/helpers, and image delivery source. Historical documentation is evidence; current accepted requirements resolve known supersessions.

| Capability | Shared entry point / rule | Native status |
| --- | --- | --- |
| Public map areas/categories | GET /api/v1/maps/; actual public area coordinates/counts | S1 native Mapbox area selection and list fallback |
| Taxonomy and places | /api/v1/areas/, categories/, places/; published curated projection | Guests and Explorer use the public summaries. Verified Explorer+ uses the authenticated catalog for browse and search titles. The guide endpoint controls detailed content and coordinates. |
| Premium teasers | Generic names/opaque IDs; approved cover preview; only editorial Featured title exception | S1 opaque preview sheet; no protected names, details, coordinates or galleries |
| Account/session | Existing Supabase Auth; bearer verified by /api/v1/me/ and viewer_access | S2 native email sign-in and sign-out, secure session refresh, and account-scoped cache. Registration, confirmation, and recovery use the website. |
| Bucketlist / Portfolio | GET and POST /api/v1/bucketlist/ and /api/v1/portfolio/; owner plus active Explorer+ | S5 uses the shared operations. A visit moves a saved destination to Portfolio. |
| Traveler identity | GET and versioned PUT /api/v1/traveler/ | S5 uses all 63 website identity labels. Account settings controls public review badge consent. |
| Profile/avatar | PATCH /api/v1/me/, POST /api/profile/photo/, GET /api/avatars/:id/ | S5 uses an owner-filtered RLS read for approved and pending photo IDs. Public delivery remains through the approved avatar endpoint. |
| Trip library | GET /api/v1/itineraries/library/?page=N; owner/premium; 12-row pages | S3 reads summaries in server order and appends subsequent pages on request. Creation and cover rotation are S6 work. |
| Planner transactions | GET and PATCH /api/v1/itineraries/:id/; owner/premium/version locking | S3 reads one owned trip and sends the existing `save_changes` action with `version` and `payload.items` for notes and paired optional times. S6 adds structural mutations. |
| Planner catalog | /api/v1/planning-places/; one required area per new trip | S6 pending |
| Reviews and likes | /api/v1/reviews/, /api/v1/reviews/:id/, /api/v1/review-likes/ and review_like_counts; owner, moderation, and stale guards | S7 native feed, draft, and owner actions. The feed confirms destination access before reading reviews. |
| Review reporting and hiding authors | /api/v1/contact/ receives the report reference and explanation | S7 reports enter support intake. Hiding an author is reversible and applies to the current account on the device. |
| Account deletion | Shared backend has no authenticated deletion lifecycle | Account Settings opens an email request to support. Self-service deletion needs authenticated identity verification, cleanup and retention rules, session revocation, and a public request resource. |
| Membership | /api/v1/me/ and /api/v1/memberships/; server-derived access and paid-through date | S7 membership details show the current status and included features. |
| Public membership plans | Existing `membership_plans` Supabase catalog, with active-row access for `anon` | Profile → Membership plans reads the same term, amount, and currency fields as web checkout. The app queries active rows using the publishable key without an account session. |
| Native digital billing | Storefront rules and verified shared entitlement fulfillment | Gated until product terms, store credentials, and authenticated purchase fulfillment and restoration are configured. |
| Images | Existing /api/media/:id/, /api/previews/:id/; prepared width variants | S1 density/focal-aware public adapter, fitted gallery; no Supabase runtime transforms |
| Contact/legal/merch | Existing public website pages and support@unlockparadise.ph | S7 links open the current pages and use the website shopping bag and ordering status in the default browser. |
| Welcome / feature tips | Installation-local state; no business writes; public demo content only | State/link scaffold S0; full experience S4/S6 |

No new Supabase project/schema, migrations, privileged grants, payment session, customer account, or private data export is introduced by S0/S1. The configured project is namkxlsdjnopixhzrvyl and the website API origin is configurable. Secret, service-role, SMTP, Google server, Mapbox download, and payment keys must never enter native runtime variables.

Public media uses actual 256/384/640/1080/1920 stored candidates where supported, density/focal-aware sizing, fitted galleries, and a useful failure placeholder. Opaque premium covers use memory-only image caching. Native maps use @rnmapbox/maps. Platform execution evidence is in VERIFICATION.md.

The detail reader sends a bearer only to the shared API after the account is verified. An active gallery resolves up to 24 images per request at its existing display width through `GET /api/v1/gallery-media/`. The server uses the viewer's existing media and Storage policies. Failed or unavailable batch entries use the individual `/api/media/:id/` route. The image loader receives only a validated short-lived Storage URL, uses no disk or shared memory cache for protected photos, and retains the mounted fullscreen images only while their guide is active. A legacy photo without a supported redirect shows the missing-photo state.

## Client refinements, 25 November 2026

- Mobile add-stop submits optional paired times with the existing `add` action. When a note is present, the existing `restore` action inserts the stop and its note with one trip version, at the end of the selected day. The client checks for the destination throughout the itinerary, preserves historical repeats, and confirms the stored time and note from the response.
- Whole-day drag is available after an owned trip response advertises `data.capabilities.reorder_days: true`. The client sends `PATCH /api/v1/itineraries/:id/` with `{ action: "reorder_days", version, payload: { day_ids } }`. The server must verify the active owner and version, accept exactly the trip's existing day IDs, and renumber the days atomically, preserving day IDs, stops, times, and notes. The date range stays fixed. The returned trip must have the requested order and a new version. The existing stop reorder operation changes positions within one day.
- Nearest-first is available after `GET /api/v1/maps/` advertises `capabilities.nearby_discovery: true`. With an area center or a user-selected location, the client sends `sort=distance&lat=…&lng=…` with the normal destination search and category filters. The server sorts the full authorized result before pagination using an approved location projection, with a stable tie-break and unknown distances last. The summary response keeps today's guest/free/member privacy rules. The device rounds the origin to three decimals and only sends it to the configured API.
- Getting there supports optional ordered `place_details.travel_legs` entries with mode, from, to, optional minutes, optional max_minutes, and optional wait_minutes. The current road time, departure port and boat time populate a two-leg guide when the list is absent. Publish additional legs through the authenticated detail endpoint. Waiting time is labeled separately from the moving-time total.

The current shared API does not advertise either capability. Staging deployment of the server changes needs a separate website/backend change. Nearby accommodation and tour contact admin work remain in the later phase.
