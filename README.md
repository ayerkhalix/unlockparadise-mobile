# Unlock Paradise mobile

Native iOS/Android app for Unlock Paradise, built with Expo SDK 58, React Native, TypeScript, Expo Router, native Mapbox, and the existing website/Supabase backend.

## Current checkpoint

This repository is an internal preview. Map supports area browsing, search, native destination previews, and a fitted gallery. Native sign-in opens shared guides and reviews. Explorer+ members can use Bucketlist, Portfolio, and a trip planner with day routes and itinerary export. Profile includes photo editing, traveler preferences, and membership status.

The guest API exposes public area coordinates, cards, and photos. Sign-in is required for full guides and exact destination coordinates. The public web preview shares the bundled welcome tour. First-time users can skip or complete it, and Profile → Help offers replay and Map tips. See [docs/VERIFICATION.md](docs/VERIFICATION.md) for verification and outstanding device coverage.

Profile photo selection uses the Expo SDK system photo picker. Rebuild an installed development client after adding the picker. Expo Go includes the picker for previewing the flow.

The complete [MASTER_PROMPT.md](MASTER_PROMPT.md) is included. The owner chose a separate repository rather than the prompt's default `mobile/` subfolder. All such paths now refer to this root; the original full prompt is retained verbatim.

## Run locally

Use Node 24 (the tested local runtime is 24.11.1) and npm 11.

```sh
npm ci
```

Copy `.env.example` to `.env.local`. Use the existing public Supabase URL/publishable key and a native-compatible public Mapbox `pk.` token. The local checkout has the existing public configuration privately populated. No service-role, Mapbox secret, database, SMTP, or payment credential belongs in `EXPO_PUBLIC_` values.

```sh
npm run android
```

This generates the ignored Android project, builds the development client, and launches on an available Android emulator/device. Local builds need Java 17 and the Android SDK. `npm run ios` requires macOS and Xcode. Do not hand-edit generated `android/` or `ios/`; use app config/plugins.

After installing the development client, run `npx expo start --dev-client`. For a lighter browse-only preview, `npx expo start --go` uses Expo Go with a clearly labeled static Palawan illustration; it cannot verify native Mapbox. Location is requested only after tapping **My location** and is never required to browse.

### Windows emulator build

If Ninja fails with `mkdir … No such file or directory`, use the local Gradle init script. It keeps C++ intermediates under a short user directory and limits native compilation to two jobs per module. On this checkout a drive mapping also shortens the JVM build paths. Choose an unused drive letter and keep the project in a subfolder, which Expo autolinking requires.

```powershell
subst U: (Split-Path -Parent (Get-Location).Path)
Set-Location U:\unlock-paradise-mobile
npx expo prebuild --platform android
$taskInit = (Resolve-Path 'scripts/windows-android.gradle').Path
$taskCache = Join-Path (Get-Location).Path 'artifacts/gradle-s1-cache'
$taskJvm = '-Dorg.gradle.jvmargs=-Xmx2048m -XX:MaxMetaspaceSize=1024m -XX:ActiveProcessorCount=3'
.\android\gradlew.bat -p android -I $taskInit app:assembleDebug '-PreactNativeArchitectures=x86_64' --max-workers=2 --no-watch-fs --project-cache-dir $taskCache $taskJvm '-Pkotlin.compiler.execution.strategy=in-process'
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
npx expo start --dev-client --localhost
```

`eas.json` includes development, iOS simulator development, preview, and production profiles. Cloud builds require the owner's existing EAS account/project and public environment configuration; none is fabricated or provisioned here. Use `npx eas-cli@latest build --profile development --platform android` after that setup. Apple signing/store registration and production URL association remain external setup steps.

See [release preparation](docs/RELEASE.md) for build environments, device verification, privacy information, and store prerequisites.
See the [Windows TestFlight setup](docs/TESTFLIGHT.md) for the iOS profile, Leon’s signing steps, and compatible updates.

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
