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
| Native digital billing | Storefront rules and verified shared entitlement fulfillment | Gated until product terms, store credentials, and authenticated purchase fulfillment and restoration are configured. |
| Images | Existing /api/media/:id/, /api/previews/:id/; prepared width variants | S1 density/focal-aware public adapter, fitted gallery; no Supabase runtime transforms |
| Contact/legal/merch | Existing public website pages and support@unlockparadise.ph | S7 links open the current pages and use the website shopping bag and ordering status in the default browser. |
| Welcome / feature tips | Installation-local state; no business writes; public demo content only | State/link scaffold S0; full experience S4/S6 |

No new Supabase project/schema, migrations, privileged grants, payment session, customer account, or private data export is introduced by S0/S1. The configured project is namkxlsdjnopixhzrvyl and the website API origin is configurable. Secret, service-role, SMTP, Google server, Mapbox download, and payment keys must never enter native runtime variables.

Public media uses actual 256/384/640/1080/1920 stored candidates where supported, density/focal-aware sizing, fitted galleries, and a useful failure placeholder. Opaque premium covers use memory-only image caching. Native maps use @rnmapbox/maps. Platform execution evidence is in VERIFICATION.md.

The S2 detail reader sends a bearer only to the shared API after the account is verified. Protected photos use a validated prepared-media redirect from `/api/media/:id/` to the configured project’s Storage origin. The image loader receives the short-lived URL without a bearer and uses no disk or memory cache. A legacy photo without a supported redirect shows the missing-photo state.
