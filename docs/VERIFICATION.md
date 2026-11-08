# S0 verification

Scope: the first mobile foundation slice. Executed on the Windows development host with Node 24.11.1/npm 11.6.2. Private logs, screenshots, and backend evidence are in ignored `artifacts/`; they are not credentials or production deployment artifacts. This ledger belongs to the S0 foundation commit that contains it.

## Executed checks

| Check | Observed result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | 9 passed; 0 failed |
| `npm run format:check` | Passed for source, scripts, tests |
| `npx expo install --check` | Dependencies match SDK 58 |
| `npx expo-doctor` | 20/20 passed |
| `npm run check:bundle` | Android and iOS production Hermes bundles exported successfully |
| `npm run verify:backend` | Real staging public metadata: 4 areas, 8 categories. Anonymous and invalid-bearer profile reads: 401. GET only; 0 mutations. |
| `npm run check:release` | No credential patterns, local environment files, or private captures among non-ignored files |
| Lockfile / prompt integrity | Direct versions pinned; lock metadata matches package.json. MASTER_PROMPT.md byte-identical to the website's current 12,193-word prompt. |

Unit checks exercise API origin/path confinement, public auth omission and private auth requirement, response decoding/errors, cancellation/timeout, large Unicode secure-session chunking, failed/concurrent writes, welcome parsing, safe link precedence, and public-query survival across auth initialization while sign-out removes account-scoped data. Secure-session tests use an injected storage adapter; no real customer login or session migration is claimed.

## Actual native execution

- Target: local Android emulator `emulator-5554`, AVD `Medium_Phone_API_36.0`, reported model `sdk_gphone64_x86_64`, Android 16/API 36, 1080×2400, density 420. Default emulator refresh setting; explicit peak/min refresh overrides were unset. Java 17, Android SDK/ADB, Expo Go 58.0.5, development Metro build. This is a virtual device with emulated battery/thermal behavior, not physical-device performance evidence.
- Cold root launch rendered Map, its labeled Palawan preview, and real staging region rows. Native tabs selected and opened Map, Trips, Saved, and Profile. Trips' Back to Map action returned to Map.
- Native switch thumb changed the theme. A full Expo Go process stop/restart retained the dark preference. Light/dark captures were inspected. The native appearance setting is stored in SQLite, separately from secure session storage.
- Captures: `android-map-light.png`, `android-map-dark.png`, `android-trips.png`, `android-saved.png`, `android-profile-light.png`, `android-profile-dark.png`, `android-theme-persisted.png`, and `android-map-return.png`, with matching hierarchy evidence where captured.
- Startup initially exposed a stranded public loading observer when Supabase's initial-session event cleared the whole query cache. Fixed by retaining public observers and isolating the account namespace; verified with real region rendering and a regression test.
- Expo UI's labeled Android Switch ignored direct thumb taps in this tested runtime although label taps worked. Replaced with React Native's actual platform Switch; direct-thumb behavior and persistence then passed.

## Explicit limits and next checks

iOS bundle generation passed, but no iOS native runtime, VoiceOver, device-specific layout, or physical performance was verified on Windows. Proposed future physical baselines are iPhone 16/iOS 26 and Pixel 8a/Android 16, subject to actual device availability; record real OS/build/refresh/power/thermal state when running them. Do not infer their performance from the emulator. Full TalkBack/accessibility and larger-text sweeps remain part of later feature calibration.

S0 does not include the interactive Mapbox map, real account sign-in/refresh/logout, native callback token exchange, universal-link association, collections, planner, reviews, payments, full onboarding, an installable release binary, or store publishing. Custom-scheme and startup classification are unit-checked scaffolds; Expo Go is not evidence that production URL association is configured. S1 needs a native Mapbox-compatible development build. No EAS account/project or paid remote simulator session was created. The provisional `ph.unlockparadise.mobile` identifiers are local config, not registered store assets.

The existing website tooling was not changed by this isolated mobile phase, so it was not rebuilt for the mobile-only commit. Existing website edits remain in their own repository. Backend validation is read-only; no schema, storage, account, SMTP, or payment configuration was changed.

Dependency note: the audit reports 12 moderate advisories, 0 high, and 0 critical, through Expo CLI/fingerprint and lint dependency chains (including glob/minimatch). Its suggested force fix includes an incompatible Expo downgrade. Do not run `npm audit fix --force`. Preserve SDK/lock compatibility and reassess supported patches; no zero-vulnerability claim is made.
