# Implementation decisions

## 1. Separate repository (owner request, 8 November 2026)

This root is the mobile application. The full website master prompt is copied verbatim to MASTER_PROMPT.md; its `mobile/` prefix means this root. The source website checkout is referenced read-only and retains its independent changes. No remote repository visibility, push, deployment, or store submission is inferred from creating this local Git repository.

## 2. S0 scope and dependency versions

Created with official create-expo-app 5.0.0 default@sdk-58. Registry and installed sources confirm Expo 58.0.23, React Native 0.88.1, React 19.3.0, Expo Router 58.0.30. Node 24.11.1/npm 11.6.2 run locally. Expo modules use SDK-compatible installation; versions and lockfile are pinned. TypeScript and lint configuration are project-owned.

Official current docs verified SDK 58's stable `expo-router/native-tabs` import; older skill examples still use the unstable path. Installed types confirm Expo UI universal native controls and SQLite/SecureStore APIs. The generated example components are removed with targeted file edits because their demo UI and web CSS are not part of the product.

The Expo UI universal labeled Switch was evaluated on Android. The label toggled it, but a direct thumb tap was consumed without a value change in Expo Go 58.0.5. S0 uses React Native's real platform Switch with an accessible label instead; both its touch behavior and persistence are runtime checks. Reassess Expo UI when testing the S1 development build rather than shipping the observed broken target.

## 3. Map provider and native runtime

The website uses Mapbox. @rnmapbox/maps 10.3.17 is the current registry release inspected; it needs native code and cannot run in Expo Go. Do not install it into the S0 Expo Go shell and then claim the map is verified. S1 must confirm SDK 58 / RN 0.88 native compatibility, native-public token restrictions, platform minimums, licensing, and build requirements before adding it. The existing Palawan illustration is explicitly a static preview.

Local Android SDK/emulator, Java 17, and an API 36 virtual device are available. Use them for S0 execution. No local iOS simulator exists on Windows; iOS bundle generation is not iOS execution. No paid EAS session is started for this phase.

## 4. Backend and session boundary

Retain the website's deployed JSON APIs, including bearer handling in serverSupabase/session and RLS-derived viewer_access. S0's real network verification is read-only. Only existing public configuration is copied into ignored .env.local. Auth uses an atomic generation/manifest SecureStore adapter so complete sessions fit without exposing refresh tokens to plain local storage. Full account UI, recovery, provider credentials, and authenticated cross-device parity are S2.

## 5. Startup and future onboarding

S0 provides bounded non-sensitive settings hydration and an allowlisted link classifier. The full welcome is disabled until S4; no completion flag is faked. Unknown/external links fail open to Map. Recognized but not-yet-supported auth/detail links open an honest preview explanation, never exchange tokens or grant access. S2 must replace this handoff with the verified PKCE/callback lifecycle before production use. S4 integrates replay/deferred-state persistence and cinematic slides.

## 6. Skills and references

Relevant project-scoped Expo, Apple/Emil, and Mobbin skill packages were copied from the existing installation under .agents/skills for continuity. They retain their source content. Official Expo/Supabase product documentation governs current compatibility; an installed skill/tool is not proof of authentication, research, or simulator access. No Mobbin research or finalized three-screen calibration is claimed at S0.

Reference links: [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), [native tabs](https://docs.expo.dev/router/advanced/native-tabs/), [Expo UI](https://docs.expo.dev/versions/v58.0.0/sdk/ui/), [SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/), [Mapbox native setup](https://rnmapbox.github.io/docs/install).
