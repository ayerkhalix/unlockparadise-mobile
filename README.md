# Unlock Paradise mobile

Native iOS/Android app for Unlock Paradise, built with Expo SDK 58, React Native, TypeScript, Expo Router, native Mapbox, and the existing website/Supabase backend.

## Current checkpoint

The authorized S1 increment adds interactive area mapping, category browsing and search, public destination cards, native preview sheets, destination summaries, and a fitted photo gallery. It preserves map/list state on return and provides explicit loading, offline, restricted, and failure states. The navy/teal/gold theme and destination photograph over a white information panel remain consistent in both appearances.

The current guest API exposes area coordinates and public cards/photos, but requires sign-in for full guides and exact destination coordinates. S1 respects that boundary; S2 will connect existing accounts. Trips, Saved, and account features remain labeled previews, and welcome stays disabled and unseen until S4. Executed checks and outstanding platform coverage are recorded separately in [docs/VERIFICATION.md](docs/VERIFICATION.md). This is a local repository on `codex/mobile-foundation`, with no remote publication yet.

The complete [MASTER_PROMPT.md](MASTER_PROMPT.md) is included. The owner chose a separate repository rather than the prompt's default `mobile/` subfolder. All such paths now refer to this root; the original full prompt is retained verbatim.

## Run locally

Use Node 24 (the tested local runtime is 24.11.1) and npm 11.

```sh
npm ci
```

Copy `.env.example` to `.env.local`. Use the existing public Supabase URL/publishable key and a native-compatible public Mapbox `pk.` token. The local checkout has the existing public configuration privately populated. No service-role, Mapbox secret, database, SMTP, or payment credential belongs in `EXPO_PUBLIC_` values.

On Windows, use a short path before the first native build. The Android SDK's bundled Ninja 1.10.2 failed on this checkout's long generated Worklets paths. A temporary drive mapping avoids changing Windows settings or dependency versions; choose an unused drive letter:

```powershell
subst U: (Split-Path -Parent (Get-Location).Path)
Set-Location U:\unlock-paradise-mobile
```

Keep the project in a subfolder of the mapped drive: Expo autolinking does not discover a package directly at a drive root.

```sh
npm run android
```

This generates the ignored Android project, builds the development client, and launches on an available Android emulator/device. Local builds need Java 17 and the Android SDK. `npm run ios` requires macOS and Xcode. Do not hand-edit generated `android/` or `ios/`; use app config/plugins.

After installing the development client, run `npx expo start --dev-client`. For a lighter browse-only preview, `npx expo start --go` uses Expo Go with a clearly labeled static Palawan illustration; it cannot verify native Mapbox. Location is requested only after tapping **My location** and is never required to browse.

`eas.json` includes development, iOS simulator development, preview, and production profiles. Cloud builds require the owner's existing EAS account/project and public environment configuration; none is fabricated or provisioned here. Use `npx eas-cli@latest build --profile development --platform android` after that setup. Apple signing/store registration and production URL association remain external setup steps.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run verify:backend
npm run verify:discovery
npm run check:bundle
npm run check:release
```

Both backend verification scripts perform GET requests only. They check public metadata, public/restricted projections, search, image delivery, and anonymous/invalid-token rejection. They create no accounts, trips, saved places, or payments.

See [docs/VERIFICATION.md](docs/VERIFICATION.md) for executed checks and platform limits, [docs/CONTRACTS.md](docs/CONTRACTS.md) for API/security parity, and [docs/DECISIONS.md](docs/DECISIONS.md) for SDK and architecture choices. Private captures, logs, and backend evidence stay in ignored `artifacts/`.
