# Shared backend and feature parity

Source inspected: the existing website's current API handlers, auth/session helpers, repositories, UX contract, RLS documentation, planner schema/helpers, and image delivery source. Historical documentation is evidence; current accepted requirements resolve known supersessions.

| Capability | Shared entry point / rule | Native status |
| --- | --- | --- |
| Public map areas/categories | GET /api/v1/maps/; actual public area coordinates/counts | S1 native Mapbox area selection and list fallback |
| Taxonomy and places | /api/v1/areas/, categories/, places/; published curated projection | S1 public browse/search/cards; guest guides/coordinates remain restricted pending S2 |
| Premium teasers | Generic names/opaque IDs; approved cover preview; only editorial Featured title exception | S1 opaque preview sheet; no protected names, details, coordinates or galleries |
| Account/session | Existing Supabase Auth; bearer verified by /api/v1/me/ and viewer_access | S2 native email sign-in and sign-out, secure session refresh, and account-scoped cache. Registration, confirmation, and recovery use the website. |
| Bucketlist / Portfolio | GET and POST /api/v1/bucketlist/ and /api/v1/portfolio/; owner plus active Explorer+ | S5 uses the shared operations. A visit moves a saved destination to Portfolio. |
| Traveler identity | GET and versioned PUT /api/v1/traveler/ | S5 uses all 63 website identity labels. Account settings controls public review badge consent. |
| Profile/avatar | PATCH /api/v1/me/, POST /api/profile/photo/, GET /api/avatars/:id/ | S5 uses an owner-filtered RLS read for approved and pending photo IDs. Public delivery remains through the approved avatar endpoint. |
| Trip library | GET /api/v1/itineraries/library/?page=N; owner/premium; 12-row pages | S3 reads summaries in server order and appends subsequent pages on request. Creation and cover rotation are S6 work. |
| Planner transactions | GET and PATCH /api/v1/itineraries/:id/; owner/premium/version locking | S3 reads one owned trip and sends the existing `save_changes` action with `version` and `payload.items` for notes and paired optional times. S6 adds structural mutations. |
| Planner catalog | /api/v1/planning-places/; one required area per new trip | S6 pending |
| Review edit/delete/likes | /api/v1/reviews/:id/, review-likes/; owner/moderation/stale guards | S7 pending; older no-edit doc is superseded |
| Membership | /api/v1/me/ and /api/v1/memberships/; server-derived access, expiry retains data | S2 status and guide access. Purchase and restoration belong to S7. |
| Native digital billing | Storefront rules and verified shared entitlement fulfillment | External/business configuration in S7; existing Xendit remains separate |
| Images | Existing /api/media/:id/, /api/previews/:id/; prepared width variants | S1 density/focal-aware public adapter, fitted gallery; no Supabase runtime transforms |
| Contact/legal/merch | Existing public catalog and support@unlockparadise.ph | Secondary parity in S7 |
| Welcome / feature tips | Installation-local state; no business writes; public demo content only | State/link scaffold S0; full experience S4/S6 |

No new Supabase project/schema, migrations, privileged grants, payment session, customer account, or private data export is introduced by S0/S1. The configured project is namkxlsdjnopixhzrvyl and the website API origin is configurable. Secret, service-role, SMTP, Google server, Mapbox download, and payment keys must never enter native runtime variables.

Public media uses actual 256/384/640/1080/1920 stored candidates where supported, density/focal-aware sizing, fitted galleries, and a useful failure placeholder. Opaque premium covers use memory-only image caching. Native maps use @rnmapbox/maps. Platform execution evidence is in VERIFICATION.md.

The S2 detail reader sends a bearer only to the shared API after the account is verified. Protected photos use a validated prepared-media redirect from `/api/media/:id/` to the configured project’s Storage origin. The image loader receives the short-lived URL without a bearer and uses no disk or memory cache. A legacy photo without a supported redirect shows the missing-photo state.
