# Mobile implementation progress

Active scope is S8 release preparation. The current checkpoint is an internal preview. MASTER_PROMPT.md remains the full specification.

| Slice | Implementation | Verification / next step |
| --- | --- | --- |
| S0 — Evidence and runnable foundation | Implemented: separate Expo repository, native tabs, light/dark theme, real public metadata, typed transport, secure-storage/auth/link/startup scaffolds, prompt and contract ledger | Verified on Android 16 emulator in Expo Go; 9 tests, types/lint, both platform bundles and backend boundary checks pass. iOS runtime and physical-device checks remain unverified; see VERIFICATION.md. |
| S1 — Public Map → destination → Back | Public discovery increment implemented with Mapbox, area/category/search browsing, paginated cards, preview sheets, destination summaries, a fitted gallery, and list/offline/error states. Implementation checkpoint `aa218c8`. | Android development APK and emulator checks passed for live tiles, markers, panning, denied location, search, destination, zoom/Fit, retained camera, offline results, and large text. Expo Go confirmed restricted previews and retained list offset. Both platform bundles, public API/media checks, and 16 tests pass. See VERIFICATION.md for pending coverage. |
| S1 — Reference-led redesign | Full-bleed Map, floating controls, editorial list, photo shelves, compact destination previews, and coordinated Trips, Saved and Profile surfaces. | See the 11 November verification entry for the redesigned screens and device coverage. |
| S1 — Apple design refinement | Consolidated Map controls and browsing panel, supported iOS glass for controls, compact native destination sheet, and grouped Profile settings. | See the Apple design verification entry for Android runtime coverage and pending iOS checks. |
| S2 — Identity and entitlement | Native email sign-in, secure session lifecycle, Profile membership, contextual sign-in, authenticated guide access, website registration/recovery, and a development PKCE callback adapter. | Demo accounts verified hosted sign-in, restored sessions, refresh, sign-out, authorization and protected media routing. Google and Apple are disabled on staging. Mail delivery remains pending. |
| S3 — Planner kernel/calibration | Initial increment implemented. Native Trips opens the paginated owned library, a trip’s days and stops, Itinerary and Schedule. One versioned action saves note and time drafts. | Hosted save/reload passed against a temporary owned demo itinerary. Complete three-screen device calibration remains pending. |
| S4 — Welcome and Map tips | Three bundled welcome slides with Skip, resume, link precedence, and Help replay. Map offers opt-in tips for visible controls and a readable Help list. | See the verification ledger for the browser and Android checks. iOS runtime and assistive-technology coverage remain pending. |
| S5 — Profile and collections | Bucketlist and Portfolio, destination collection actions, removal and Undo, profile photo and display name, traveler preferences and privacy, explicit featured selection. | Hosted demo roles and persistence passed. Android verified Explorer+ profile and collections, sign-out and the Explorer lock. See VERIFICATION.md for coverage. |
| S6 — Complete planner and Planner tips | Native library and trip forms, day management, stop reorder and move, area-scoped discovery and search, selected-day Mapbox route, local PDF export, and Planner tips | Real staging planner writes and website readback passed. Android exercised the library, add flow, and live route. See VERIFICATION.md for the remaining device matrix. |
| S7 — Secondary parity and billing boundary | Native reviews, support and legal navigation, merchandise handoff, and membership status implemented | Staging review operations verified. Self-service deletion requires a backend lifecycle. Store purchases require store configuration and entitlement fulfillment. |
| S8 — Release candidate | Internal preview. EAS environments, CI, production configuration check, Android permission exclusions, and release guide | See RELEASE.md and VERIFICATION.md for signing, provider integration, device, and measurement requirements. |

## Resume instructions

Read AGENTS.md, MASTER_PROMPT.md, DESIGN.md, UX-CONTRACT.md, docs/CONTRACTS.md, docs/DECISIONS.md, and docs/VERIFICATION.md. Inspect Git state before changes. Do not recreate the app or reset the existing website. Implement only the next authorized phase; mark unavailable provider/device checks separately from implemented code.

Initial external limits: iOS runtime needs a real device, macOS simulator, or authorized remote service. Native Mapbox comes with a development-build requirement in S1. SMTP activation, Google sign-in configuration, and digital store purchases are separate backend/provider steps, not S0 blockers.

## S0 handoff

The Map screen intentionally labels its illustration as a static preview. Trips/Saved/Profile explain their foundation status; no fake customer data is shown. The shared staging API returned four real areas and eight categories. Android checks found and fixed initial-session cache invalidation stranding a public loading observer; its regression test is included. The native appearance switch and process-restart persistence were exercised. No remote GitHub repository, EAS project, store identifier registration, production deployment, or backend mutation was created.

Remaining S1 coverage includes iOS runtime, tile and failed-image requests, multiple-photo swipe, and physical-device budgets. S2 must connect existing account identity before guides and destination coordinates can be exercised under their real access policy. Welcome remains unseen and disabled until S4.
