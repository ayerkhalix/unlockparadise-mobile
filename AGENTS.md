This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Unlock Paradise scope and continuity

Read MASTER_PROMPT.md, docs/PROGRESS.md, docs/DECISIONS.md, DESIGN.md, and UX-CONTRACT.md before changing the app. The owner explicitly requested this separate repository on 8 November 2026: interpret the master prompt's `mobile/` paths relative to this repository root. The original website repository is a separate, read-only reference; do not copy its secrets or change its database/production settings as part of mobile development.

S0 is implemented; the owner explicitly authorized beginning S1 map/destination flow and UI refinement on 10 November 2026. See docs/PROGRESS.md for the delivered increment and remaining coverage. Continue with the next explicitly authorized phase rather than treating future prompt features as already delivered. Keep implementation and device verification statuses separate. Current backend: https://unlockparadise-staging.vercel.app and Supabase project namkxlsdjnopixhzrvyl. Never create another Supabase project or duplicate customer accounts.

Project skills are under .agents/skills. Read expo-overview before relevant Expo skills. Package versions are pinned and package-lock.json is authoritative. S1's native Mapbox requires a development build; Expo Go retains a labeled static map fallback. Guest APIs provide public summaries/photos and area coordinates, but full guides and exact destination coordinates require S2 identity. Preserve that backend boundary. The welcome feature is not enabled until S4 and its unseen state must remain intact. Do not expose secret/service-role, database, SMTP, or payment keys in EXPO_PUBLIC_ variables.

Run typecheck, lint, tests, the read-only backend check, and relevant native bundle/device checks for changes. Keep credentials and captures under ignored .env.local/artifacts paths. Never claim iOS verification from an Android emulator or a web export.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
