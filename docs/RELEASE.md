# Internal preview and release preparation

The current checkpoint is an internal preview. Public distribution requires the service, signing, and device results in [VERIFICATION.md](VERIFICATION.md). [CONTRACTS.md](CONTRACTS.md) records the shared API requirements.

## Build profiles

| Profile               | Intended use                                    | Build                                                             |
| --------------------- | ----------------------------------------------- | ----------------------------------------------------------------- |
| development           | Mapbox, device debugging, and Metro             | Internal development client                                       |
| development-simulator | iOS layout and interaction checks               | Development client for an iOS simulator                           |
| preview               | Installed staging journeys, splash, and startup | Internal build with embedded JavaScript. Android produces an APK. |
| testflight            | Internal iPhone testing against staging         | iOS store-signed build with the TestFlight update channel         |
| production            | Store validation with the production services   | Store build. Android produces an app bundle.                      |

Link the owner's existing EAS project before requesting a cloud build. Configure the selected EAS environment with the four public values in [.env.example](../.env.example). Development clients and preview builds use the verified staging origin. Set the production HTTPS origin explicitly for the store profile. The build hook checks that the public Supabase and Mapbox credentials have the expected type. Verify the actual services separately before submitting. [Expo build profiles](https://docs.expo.dev/build/eas-json/) · [Expo build environment variables](https://docs.expo.dev/eas/environment-variables/usage/)

Follow [Windows TestFlight setup](TESTFLIGHT.md) to verify the existing Expo project, prepare Leon’s signing credentials, and distribute the iPhone beta.

Once signing and the chosen environment are configured, use `npx eas-cli@latest build --profile preview --platform android` or the corresponding iOS command. An internal iOS build needs provisioned test devices. The development-simulator profile targets simulator runtime. The preview profile is the target for measuring launch and splash with the JavaScript bundle embedded. [Expo internal distribution](https://docs.expo.dev/build/internal-distribution/)

The local Windows Android beta uses Gradle's `:app:assembleRelease` with `scripts/windows-android.gradle` and the `arm64-v8a,x86_64` architectures. It embeds JavaScript and the staging configuration from `.env.local`. The signed APK and its SHA-256 checksum are under ignored `artifacts/beta/`. Keep the local beta signing key and its Windows-protected password for future sideloaded updates. Android requires the same signing certificate to update an installed copy with the same package ID. If a differently signed developer build is installed, use another phone or preserve any needed local data before uninstalling it.

Run `npm ci`, `npx expo customize tsconfig.json`, `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run check:release`, and `npm run check:bundle` locally or through the Mobile checks workflow. With local staging configuration, run `npm run verify:backend`, `npm run verify:discovery`, and `npm run verify:identity`. The hosted checks read data. Account journey tests use existing authorized demo accounts and remove their temporary records.

## Opening shared destination links

The app handles HTTPS `/place/` links on the configured API host. The same links render the website destination when opened in a browser. The website must serve its `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association` responses directly over HTTPS.

The staging website includes the sideloaded Android beta signing certificate. For a Play build, set `ANDROID_APP_LINK_SHA256_FINGERPRINTS` on the website to the app signing certificate fingerprint from Play Console. Set the same `IOS_APP_LINK_TEAM_ID` on the website and in the iOS build environment before signing with an Associated Domains-capable team. Leave it empty for Xcode Personal Team builds.

## Device evidence

Record the commit, build profile, backend, model, OS, refresh rate, power and thermal state, appearance, text size, and assistive technology with each run. Use a preview or production build on a physical iPhone and Android phone for performance measurements. Record simulator and emulator runs separately.

1. Start with the master prompt's 10 Mbps down, 2 Mbps up, and 80 ms round-trip profile, then repeat relevant cases offline and at 1 Mbps with 200 ms latency. Record the cold or warm process, disk, and image-cache state.
2. Time readable onboarding, responsive Map controls, and the usable pannable map as separate milestones. Capture at least 20 samples for each p95. Use a native profiler for 30-second map, sheet, and list interactions and record UI and JavaScript stalls separately.
3. Capture image transfer bytes and dimensions for the first visible results. Record baseline, peak, and settled memory after 30 repeat visits to Map, a destination, its gallery, and the welcome tour.
4. Exercise the journeys and accessibility cases in [the master prompt](../MASTER_PROMPT.md#17-verification-and-definition-of-done). Capture both themes, large text, VoiceOver and TalkBack, and reduced motion where available. Record the exact Back position, cover and gallery behavior, the draft guard, timed and flexible reorder semantics, and the PDF share sheet.

Keep captures and timing logs under ignored `artifacts/`. Record completed cases and limitations in the verification ledger. The public browser export can help review guest navigation and responsive layout.

## Store preparation

| Data or permission          | App behavior to verify in the release archive and listing                                                                                                                                                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account and membership      | Supabase Auth handles email sign-in. SecureStore persists the session. The API verifies current membership and paid-through dates.                                                                                                 |
| User content                | Profile photo, reviews, saved places, and itinerary edits sync with the existing service. Approved author profile photos use the public avatar route where available. Unsubmitted review drafts use account-scoped secure storage. |
| Review identity and support | The account's review badge preference controls its public traveler identity. Reports send the review reference, reason, display name, and reply email to the existing support intake.                                              |
| Photos and location         | The system photo picker supplies the chosen profile photo. Location is requested when the person taps My location. The release archive must match the foreground-only location flow and the system photo picker.                   |
| Mapping                     | Mapbox renders native maps. Verify its SDK data declarations and the attribution control and telemetry options on the installed release build.                                                                                     |
| Payments and merchandise    | Native digital purchases are unavailable in this checkpoint. The merchandise entry uses the existing website catalog, bag, and ordering status.                                                                                    |

Use the actual release archive and downstream provider behavior to complete App Privacy and Google Play Data safety answers. Inspect the iOS privacy manifests and Android merged permissions for that archive. Confirm the privacy, support, and deletion links before submitting. Account deletion still needs the shared authenticated lifecycle and public request resource. Verify reporting and moderation delivery and any activated store purchase and restoration end to end. [Expo privacy manifests](https://docs.expo.dev/guides/apple-privacy/) · [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) · [Google Play account deletion](https://support.google.com/googleplay/android-developer/answer/13327111)

Draft listing copy

- Name **Unlock Paradise**
- Subtitle **Explore Palawan**
- Short description **Discover Palawan destinations and plan your next itinerary.**
- Description **Explore Palawan by area and category. Sign in to read destination guides and share reviews. Explorer+ opens premium guides, Bucketlist, Portfolio, and a day-by-day trip planner.**
