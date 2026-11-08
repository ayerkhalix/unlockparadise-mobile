# Mobile implementation progress

Active scope: S0, the first phase requested by the owner. This is a standalone repository; MASTER_PROMPT.md remains the full future specification.

| Slice | Implementation | Verification / next step |
| --- | --- | --- |
| S0 — Evidence and runnable foundation | Implemented: separate Expo repository, native tabs, light/dark theme, real public metadata, typed transport, secure-storage/auth/link/startup scaffolds, prompt and contract ledger | Verified on Android 16 emulator in Expo Go; 9 tests, types/lint, both platform bundles and backend boundary checks pass. iOS runtime and physical-device checks remain unverified; see VERIFICATION.md. |
| S1 — Public Map → destination → Back | Pending | Native Mapbox compatibility/build setup; real browse/detail flow |
| S2 — Identity and entitlement | Pending | Reuse existing accounts; secure callback/exchange/recovery and trusted entitlement |
| S3 — Planner kernel/calibration | Pending | Requires S1/S2 real authorized flows; calibrate three screens |
| S4 — Welcome and Map tips | Pending | Use startup scaffold; three slides and mutation-free contextual tips |
| S5 — Profile and collections | Pending | Requires real owner/premium state |
| S6 — Complete planner and Planner tips | Pending | Preserve latest Schedule, slot/time, global-save, and return rules |
| S7 — Secondary parity and billing boundary | Pending | Reviews/support/account lifecycle; store billing remains gated |
| S8 — Release candidate | Pending | Both-platform/device evidence and release configuration |

## Resume instructions

Read AGENTS.md, MASTER_PROMPT.md, DESIGN.md, UX-CONTRACT.md, docs/CONTRACTS.md, docs/DECISIONS.md, and docs/VERIFICATION.md. Inspect Git state before changes. Do not recreate the app or reset the existing website. Implement only the next authorized phase; mark unavailable provider/device checks separately from implemented code.

Initial external limits: iOS runtime needs a real device, macOS simulator, or authorized remote service. Native Mapbox comes with a development-build requirement in S1. SMTP activation, Google sign-in configuration, and digital store purchases are separate backend/provider steps, not S0 blockers.

## S0 handoff

The Map screen intentionally labels its illustration as a static preview. Trips/Saved/Profile explain their foundation status; no fake customer data is shown. The shared staging API returned four real areas and eight categories. Android checks found and fixed initial-session cache invalidation stranding a public loading observer; its regression test is included. The native appearance switch and process-restart persistence were exercised. No remote GitHub repository, EAS project, store identifier registration, production deployment, or backend mutation was created.

Next authorized slice is S1: confirm native Mapbox compatibility and configuration, move to a development build, connect public discovery/detail/gallery, and verify exact-position Back plus network/location/locked-place fallbacks. Do not treat the preview as the interactive map or the auth storage scaffold as a completed login flow.
