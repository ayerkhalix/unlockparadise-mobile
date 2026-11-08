# Unlock Paradise mobile

Native iOS/Android app foundation for Unlock Paradise, built with Expo SDK 58, React Native, TypeScript, Expo Router native tabs, and the existing website/Supabase backend.

## Current checkpoint

S0 establishes Map, Trips, Saved, and Profile navigation; navy/teal/gold light and dark themes; public region metadata; a bounded API client; secure session-storage and startup/link scaffolds. It is a foundation preview. Interactive mapping, sign-in screens, saved collections, planning, and cinematic onboarding are tracked as later slices in [docs/PROGRESS.md](docs/PROGRESS.md).

Verified in the local Android 16 emulator with Expo Go. Types, lint, nine tests, real read-only backend checks, Expo Doctor, and Android/iOS bundle exports pass. iOS execution remains unverified on this Windows host. The first implementation checkpoint is on `codex/mobile-foundation`; this is a local repository with no remote publication yet.

The complete [MASTER_PROMPT.md](MASTER_PROMPT.md) is included. The owner chose a separate repository rather than the prompt's default `mobile/` subfolder. All such paths now refer to this root; the original full prompt is retained verbatim.

## Run locally

Use Node 24 (the tested local runtime is 24.11.1) and npm 11.

```sh
npm ci
```

Copy `.env.example` to `.env.local` and enter only the existing public Supabase URL/publishable key. The local development checkout already has these copied privately from the website. No service-role, database, SMTP, or payment credential belongs here.

```sh
npm run android
```

This launches S0 in Expo Go on an Android device/emulator. Alternatively run `npm start` and open its QR link in a matching Expo Go installation. `npm run ios` needs an available iOS device or a macOS simulator; Windows does not provide a local iOS simulator.

S1 will add the native Mapbox module and then use an Expo development build; Expo Go is intentionally the lower-cost verification route for S0. The static Palawan artwork currently shown is an approved existing asset, not a functioning map.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run verify:backend
npm run check:bundle
npm run check:release
```

The backend verification performs GET requests only. It checks public map metadata and anonymous/invalid-token rejection of the profile endpoint. It creates no accounts, trips, saved places, or payments.

See [docs/VERIFICATION.md](docs/VERIFICATION.md) for executed checks and platform limits, [docs/CONTRACTS.md](docs/CONTRACTS.md) for API/security parity, and [docs/DECISIONS.md](docs/DECISIONS.md) for SDK and architecture choices. Private captures, logs, and backend evidence stay in ignored `artifacts/`.
