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

## 7. S1 authorization and public-reader boundary (10 November 2026)

The owner explicitly chose “Also begin S1 map and destination flow” during this task. Preserve S0's theme, native tabs, secure storage and unseen welcome state. UI refinement extends the established navy/teal/gold system rather than introducing another design system.

Read-only inspection of the current catch-all API, places/maps repositories, media/preview routes, focal-point and stored-variant helpers, and RLS contract found a crucial distinction: ordinary public destination cards and photos are readable anonymously, but ordinary **guides and coordinates require sign-in**. A real public Canigaran Beach detail request returned 403. Premium destination guides also returned 403. This is existing policy, not permission to loosen RLS. S1 displays public summaries and truthful access states; S2 owns authenticated detail verification. Map markers in S1 represent the four public **areas**, not invented destination coordinates.

The anonymous client never sends a bearer to image endpoints. Public image URLs are restricted to configured-origin media/previews/editorial paths, select supported density-aware widths, and never use Supabase runtime transforms or archive originals. Premium previews use opaque IDs, generic names, and memory-only cache. Ordinary public cards are parsed into an explicit projection; premium fields are defensively stripped before caching. No backend file or setting is changed.

## 8. Native compatibility and build configuration

Installed with Expo CLI and pinned: @rnmapbox/maps 10.3.17, expo-dev-client 58.0.18, expo-location 58.0.20. The Mapbox package declares RN >=0.79 and uses native Mapbox 11.33.0; this permits attempting SDK 58/RN 0.88 compilation but is not itself proof of runtime compatibility. Its install page still describes 10.2 defaults, so installed 10.3.17 metadata is authoritative for native versions. Android sources are generated by Expo, never hand-edited. EAS profiles have no invented project ID or paid job. A local Android development build is being verified.

The existing website's **public pk token only** passed a Mapbox style GET without a browser origin and was placed in ignored mobile .env.local. No secret/download token was copied. Retain Mapbox satellite imagery, with satellite-streets labels to make native browsing readable, and keep the SDK's attribution and logo visible. Production token restrictions, account billing/licensing and physical performance remain release checks.

## 9. Interaction/reference decisions

Observed the existing S0 Android screen: a large static illustration and noninteractive region rows displaced useful browsing. Adapted the approved project contract into compact native search/area controls, a map viewport, and a readable browse panel with real category photography. Real-app Mobbin research is unavailable; no invented screenshots or motion claims. Official SDK 58 Image/UI/Location docs, Expo Router stack docs, React Native 0.88 ScrollView docs and RNMapbox MapView/Camera/ShapeSource docs were checked.

The Expo UI universal BottomSheet was inspected: its Android modal backdrop blocks map input even when transparent. The main browse panel therefore stays nonmodal, with an explicit Map/List control, while destination previews use an actual native Router form sheet. Large text and short landscape screens use the list layout. The retained mounted map/results own camera, filters and scroll; opening a destination does not serialize records in routes or rebuild the list. Explicit Previous/Next and Fit photo actions complement gallery gestures. Gallery changes and camera selection are immediate; native stacks/sheets own transitions.

The browse API can remove release fixtures after pagination, and has no total/next cursor. Known area/category counts support continuation through a shortened page, with a consecutive-empty guard. Search uses the API's bounded page contract. A dedicated public by-ID summary endpoint and fully reliable cursor metadata would be useful additive backend work, but the website remains read-only in this task.

## 10. Reference-led redesign (11 November 2026)

The first owner reference sets the Map composition. The second informs the editorial list, photographic cards, and serif titles. Keep four native tabs and expose the editorial list from Map. Area markers use the public catalog. Destination images and availability come from the public API projection. The attached imagery does not supply customer, itinerary, rating, or destination coordinate data.

Mapbox owns the compass, labels, and attribution. The compass fades at north. A nonmodal category shelf leaves the map interactive, and Expo Router owns the destination form sheet. A compact list sits above the native search keyboard. Category browsing and search can span Palawan, with the staging metadata's global category counts supporting pagination. [React Native Keyboard](https://reactnative.dev/docs/keyboard) · [RNMapbox MapView](https://rnmapbox.github.io/docs/components/MapView)

## 11. Apple design refinement (11 November 2026)

Search and the map utilities occupy one row. The area selector, category choices, and results share a single opaque panel, which stays mounted during a destination preview to retain scroll position. Supported iOS builds use regular Liquid Glass only for the floating search and tool controls. Android, older iOS, and Reduce Transparency use opaque controls. Native tabs and the form sheet use their platform transitions. Mapbox owns the brief camera ease on deliberate recenter actions and respects Reduce Motion. [Apple on Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/) · [Expo GlassEffect](https://docs.expo.dev/versions/v58.0.0/sdk/glass-effect/) · [Mapbox Camera](https://rnmapbox.github.io/docs/components/Camera)

## 12. S2 shared account boundary (12 November 2026)

Existing password accounts use native Supabase Auth and the hosted provider’s sign-in limits. Email registration and recovery open the website, which owns its additional throttling, password validation, and email delivery. First-time Google users review the existing policies and use the same owner-verified agreement endpoint from Profile. Older password-only accounts can predate the terms timestamp.

The shared `/api/v1/me/` endpoint verifies the signed-in owner and resolves `viewer_access`. An active view rechecks every 30 seconds and on foreground, with a maximum 60-second freshness window. The existing endpoint does not return an expiry for every entitlement source, so the app uses a bounded recheck and the backend still enforces each protected read. `/api/v1/memberships/` supplies plan details and paid-through information. Public browse results remain guest-safe. Authorized users can open the full guide from its destination preview.

Installed builds use Google's shared Supabase provider through the system browser with S256 PKCE and the registered `unlockparadise://auth/callback?flow=**` return path. Expo Crypto supplies the SDK's missing Web Crypto operations when necessary. The project reported `google=true` on 1 December 2026. Expo Go and web preview delegate account access to the website. Validate the sign-in journey on each platform and meet App Store login-service requirements before submission. [Supabase native linking](https://supabase.com/docs/guides/auth/native-mobile-deep-linking) · [Expo WebBrowser](https://docs.expo.dev/versions/v58.0.0/sdk/webbrowser/) · [Apple login services](https://developer.apple.com/app-store/review/guidelines/#login-services)
## 13. Planner kernel (16 November 2026)

S3 uses the existing itinerary library, owner detail read, and `save_changes` RPC via the website API. The adapter normalizes PostgreSQL minute-aligned values such as `08:00:00` to `08:00` and compares the returned edited fields before accepting a save. PATCH requires an expected version and receives no automatic resubmission. Staging access and an eligible owned trip remain external prerequisites for hosted write verification.

Planner drafts are kept in the active screen and anchored to the version initially edited. A stale version leaves the draft visible and offers an explicit discard and reload. The library and detail cache are scoped to the verified account and purged on lost access. Compact covers use the existing authenticated media reader. The planner uses the bundled Expo UI time control and shares the established theme and action components. [Expo SDK 58 DateTimePicker](https://docs.expo.dev/versions/v58.0.0/sdk/ui/drop-in-replacements/datetimepicker/)

## 14. Welcome and Map help (16 November 2026)

The startup coordinator bounds installation-local reads and updates the welcome route before ordinary Map can mount. A recognized app link defers an unseen or interrupted welcome. The same coordinator closes a replay on an incoming recognized link. Explicit Help replay uses temporary slide state and native Back.

The four Map tips use separate installation-local progress and current target measurements. Mapbox projects public area markers when the guide is active. The static map preview uses the real area selector and category UI, with text help for unavailable targets. Demos use one prepared public photo and the existing island outline. See the [welcome asset manifest](../assets/welcome/README.md).

## 15. Profile and saved collections

The website accepts confirmed, email-only password sessions after its normal sign-in. Several staging demo profiles have neither a legacy ID nor a terms timestamp. Native now follows the website password path and keeps its profile-owner and entitlement checks. Social callback sessions still use the website’s account completion.

Bucketlist and Portfolio use the existing atomic collection operations, including Undo for removals. The destination star writes the same profile field independently of either collection. The shared backend migration permits a verified Explorer+ owner to feature a published destination they can access. The native traveler labels use the same 63 combinations as the website.

The app reads its own avatar association through the existing RLS policy and loads approved pictures from the public avatar route. Multipart uploads use the existing moderated profile endpoint and the OS photo picker. Avatar visibility and review badge consent follow their separate server policies.

## 16. Trip planning

Create requires one area and derives dated duration from the inclusive calendar dates. Native trip changes use the existing owner and version checks. Reorder sends the complete day order and the server assigns time slots. Cross-day move appends the stop and keeps its own time. The account cache is revalidated after a conflict or ambiguous response.

Planner discovery uses the trip-bound catalog. Name search filters by destination title, and Explore uses the area's available categories with transport and asset facets. Opening a guide pushes it above the mounted result list. Bucketlist updates and itinerary additions use their existing independent endpoints.

My route draws the selected day's authorized stops and their order on Mapbox. Its map uses a development build. Export renders the confirmed itinerary into a temporary on-device PDF and presents the platform share sheet. The installed client can share a text itinerary if its native PDF modules are unavailable.

The empty itinerary library offers a short setup tip with installation-local progress independent of Map. The full planner walkthrough lives in Help → Feature tips. Cover motion runs on visible cards with a foreground, reachable Wi-Fi or Ethernet connection and pauses for system Reduce Motion and screen-reader use.

## S7 reviews, support, and membership

The review feed opens from a verified destination guide and projects approved reviews plus the viewer's own moderation rows. Review-like counts and the viewer's like come from the existing database function. The editor keeps a private draft per account and destination. It sends the original review timestamp when editing and preserves the website's body formatting when only the title or rating changes.

The review API does not currently include other authors' approved avatar IDs. The app can display its existing approved profile photo for the owner and uses initials when an author photo is unavailable. The app shows the primary traveler identity only when the server includes the consent-filtered badge.

Reports enter the established contact intake with the review reference. Hiding authors is local to the account on that device. Account Settings provides a support contact for deletion requests. Self-service requires an authenticated shared endpoint and lifecycle for record cleanup, required retention, and session revocation. These capabilities are prerequisites for a release verification pass.

The merchandise entry opens the retailer's existing public pages in the default browser, preserving its collection photography, sizing, care, bag, and ordering status. Membership details use the existing entitlement API. Native payments require configured store products, agreed one-time access terms, and a verified server mechanism for purchase, restore, expiry, and revocation. [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) · [Google Play payments policy](https://support.google.com/googleplay/android-developer/answer/9858738) · [Google Play account deletion](https://support.google.com/googleplay/android-developer/answer/13327111)

The November membership brief requests the savings shown by the current website. Derive the comparison from the live one-month pass and label Best value only when a pass has the lowest price per month. The native pass review creates no payment session. Expo web can open the existing website checkout. The website picker does not accept a preselected term in the URL, so checkout asks the customer to select and confirm the term there.

## S8 release preparation

The preview and production builds select separate EAS environments. The production build hook rejects the staging API and verifies the shape of the public credentials. The GitHub checks use the existing runtime and lockfile, generate Expo Router types, and export all three platforms.

The system photo picker is the only profile photo entry point. Expo configuration removes camera, microphone, and broad external storage permissions from the Android manifest. The debug manifest still includes development tools. The store archive has its own permission and privacy-manifest inspection in [RELEASE.md](RELEASE.md).

## Apple-inspired finish

The Android beta screenshots and the owner's Palawan references guided the pass. Apple's layout, typography, accessibility, motion, and sheet guidance informed the hierarchy and touch targets. The Dick Wu reviewer supplied the cross-platform review questions. Expo's native UI and design system skills guided the reuse of theme tokens and native screen ownership. [Apple HIG](https://developer.apple.com/design/human-interface-guidelines) · [Apple design reviewer](https://github.com/dickwu/apple-design-skill) · [Expo skills](https://docs.expo.dev/skills/)

| Screen | Observed issues and changes |
| --- | --- |
| Map and Discover | Category captions were small, selection colored the entire tile, and the shelf competed with the map. Increase caption size, confine selection to the icon and label, and keep the existing map and photography as the largest surfaces. |
| Destination and gallery | The first preview capture showed an empty photo, collection controls competed with the itinerary action, and letterboxing used the accent tint. Reuse a prepared shelf-size cover, give Add to itinerary the primary treatment, and use the gallery background behind fitted photos. |
| Trips | The library subtitle repeated the heading, the mode buttons looked disconnected, and separate number, photo, and menu columns squeezed stop titles. Remove the subtitle, group the mode selector, and place the number on the photo. |
| Saved and Profile | Guest Saved had double page padding, selection was hard to distinguish at a glance, and each support link had its own card. Align the guest state to the page gutter, highlight the selected label, and use one support group with dividers. |
| Welcome | Large empty space separated the masthead and art, scene text lingered during the fade, and the swipe recognizer ran on JavaScript. Start the portrait content closer to the masthead, shorten the text fade, and dispatch only committed swipe actions to JavaScript. |
| Sign-in, Help, and reviews | Focused inputs had the same outline as other inputs, website links centered their labels and chevrons, and review creation competed with secondary actions. Give focus an accent outline, align link rows, and make review creation primary. |

Software Mansion's Reanimated and Gesture Handler guidance informed anchored pinch zoom, interruptible springs, and the worklet-to-JavaScript boundary. Vercel's guidance informed the continued use of Expo Image, virtualized lists, native routes, and transform-only drag and zoom updates. Larger guide images and existing access checks keep their original owners. If an authenticated destination response omits area metadata, the picker explains that state and links to the existing itinerary discovery flow. [Software Mansion React Native best practices](https://github.com/software-mansion-labs/skills/tree/43cde80af628d103647c13bde07975d0b21b8419/skills/react-native-best-practices) · [Vercel React Native skills](https://github.com/vercel-labs/agent-skills/tree/1a2c79d4e6c4a2283dc2c614b6538cbe1ed5ca62/skills/react-native-skills)

## Reference redesign, 19 November 2026

The owner supplied four approved compositions for Map, destination, planner, and Profile. The adopted principles are photo-led discovery, progressive disclosure through a sheet, a chronological visit timeline, and a profile centered on identity and collections. The references' notification controls, extra Merch tab, ratings, mobile signal, entrance fees, membership date, and travel-segment durations are not backed by the current native data contract. The working four-tab navigation and available fields supply the implementation.

The installed Expo UI sheet is modal on Android. Discovery needs an interactive map behind an embedded panel, so a shared Reanimated and Gesture Handler panel owns its three positions. No package versions changed. The SDK 58 documentation and installed type definitions were used for the native implementation. Mobbin tools were unavailable in the session, so reference research used the owner's attachments and the maintained design context.

The first scene selected in the website's interest bit order supplies scenery for mixed interests. All six interests use The Wildcard scene. This makes the result stable when stored interest array order changes. Bundled SVGs with separate motion layers supply the traveler decoration. Actual records supply destination photos and statistics.

The camera fits the public area bounds into the visible portion of the map on initial load and overview reset. It keeps the user's camera position during sheet drags. The gallery uses the same photo order in its hero and fullscreen view. Signed-in guides use the account media endpoint because some guide photos have no public URL. Nonpremium guides can use that endpoint with a verified session, while premium guides still require Explorer+. The redirect stays subject to server authorization and the client keeps account media out of disk cache.
