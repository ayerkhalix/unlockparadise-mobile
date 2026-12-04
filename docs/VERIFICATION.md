# Verification ledger

## Compact interface polish, 24 November 2026

- The signed Android 16 emulator preview was compared with the approved four-screen captures. The Map header and bottom tab regions matched pixel-for-pixel. The four refined tabs kept their card and tile proportions. At a 335dp viewport with 135% system text, the Profile name and membership date wrapped and all five labels fit on the compact bar. Profile and Bucketlist were inspected in dark appearance.
- Android verified area/category browsing, header collapse and reveal, retained El Nido Beaches filtering across tab switches, traveler disclosure, Portfolio and Bucketlist previews, and Android Back from Bucketlist selection. Itinerary editing opened from its overflow menu. Deleting a temporary test itinerary through the library was confirmed by a fresh staging read.
- At 384 kbit/s with 250ms emulated network latency, itinerary cover frames stayed in place while their images loaded. The Destinations scroll sample recorded 136 rendered frames and 12 marked janky. Emulator timing does not establish a physical-device frame rate. Display scaling and network settings were restored.
- Type checking, lint, 58 tests, read-only staging checks, APK signing and alignment, and iOS and web exports passed. Captures and the signed APK are in ignored `artifacts/compact-polish/`. iOS device testing is pending.

## Compact navigation and planner gestures, 24 November 2026

- The signed Android 16 emulator build matched the previous Map header, labels, controls, and bottom tabs in paired captures. Destinations hid and revealed its compact header with scrolling and retained the El Nido Beaches filter across tab switches. Bayog Beach swiped from photo one to two and back. Bucketlist selection exited with Android Back.
- Explore options showed the two-column, eight-category grid for the selected trip area and day. Android verified the return to Categories, the Profile traveler disclosure, and Back from Edit profile. The compact Profile was inspected in both appearances and on a narrow viewport at 1.35× text.
- A hold-and-drag reordered two stops in a temporary Explorer+ itinerary. A fresh staging read confirmed the order, notes, and slot assignments. The temporary itinerary was removed. Row measurements merge on the UI thread so consecutive layout events retain every measurement.
- Type checking, lint, 57 tests, the read-only staging checks, the release scan, APK signing and alignment, and iOS and web exports passed. The APK and captures are in ignored `artifacts/planner-reorder/`. iOS device execution is pending.

## Guest and Explorer visual polish, 23 November 2026

- The signed Android build rendered the photographic guest Profile, the illustrated itinerary and Bucketlist examples, marked destination cards, and the annual pass summary. The example captions came from the public catalog covers bundled with the build.
- Signing in as a free Explorer preserved the selected annual term. The updated profile showed a separate Bucketlist icon beside the collection shortcut, and that shortcut opened Membership on the final signed APK.
- The web preview verified guest Profile, annual pass review, the website checkout entry, and the two sample captions and plans action at a 320-pixel dark viewport. Type checking, lint, 55 tests, the release scan, read-only staging checks, Android signing, and iOS and web exports passed. Captures and the APK are in ignored `artifacts/explorer-polish/`. iOS device verification is pending.

## Guest and free Explorer refinement, 23 November 2026

- The signed Android emulator build showed guest Profile, the sample Itineraries and Bucketlist, and an opaque destination preview with the plans action visible alongside its cover. A guest selected the annual term and opened its saved price and purchase availability.
- Signing in from that review preserved the selected term. The free Explorer account showed a named public recommendation, one compact collection preview, and a direct plan entry from Itineraries and Bucketlist. The Explorer+ demo retained the itinerary library, Bucketlist selection, and destination actions.
- An appearance change exposed an unbound imperative router in the shared menu. The rebuilt APK uses route-scoped navigation. The free Explorer itinerary preview rendered in dark appearance at 320 dp with 1.3× text and opened Profile settings from the menu.
- The web preview passed guest Profile, annual pass review, and the checkout handoff entry. Type checking, lint, scoped formatting, 55 tests, the credential scan, read-only staging API checks, signed Android packaging, and iOS and web exports passed. The APK and captures are in ignored `artifacts/explorer-refinement/`. iOS device verification is pending.

## Bucketlist selection and removal, 23 November 2026

- The signed Android build verified long press and Select, toggling checkboxes, Back to exit selection, and removing one or two destinations while the remaining rows stayed visible. Undo restored both destinations on staging. The test restored the original demo Bucketlist and verified the Portfolio snapshot.
- Type checking, lint, scoped formatting, 55 tests, the release scan, the read-only staging check, Android signing, and iOS and web exports passed. The APK and screenshots are in ignored `artifacts/bucketlist-selection/`. iOS device verification is pending.

## Branded interactions and planner controls, 23 November 2026

- The signed Android 16 emulator build displayed the transparent map header and the right-side drawer below the system status indicators. The Map Portfolio shortcut was absent. Web smoke checks also verified the drawer, Help navigation, and the header’s light and dark appearances.
- The Explorer+ demo session exercised trip options, the branded delete confirmation and cancel action, the calendar, and the stop-time dial. The dial applied 2:16 PM to the draft, and discarding the draft preserved the original itinerary.
- The Android recording showed the paper plane fly toward the Bucketlist tab after saving a destination. The saved-bookmark control removed that destination, Undo restored it, and the test restored the original Bucketlist.
- Type checking, lint, 54 tests, the release scan, read-only staging API checks, Android release signing, and iOS and web exports passed. The iOS device run is pending. The APK and drawer capture are in ignored `artifacts/branded-interactions-final/`. The remaining interaction captures are in `artifacts/branded-interactions/`.

## Fixed tab header, 23 November 2026

- The signed Android build displayed one brand header in the same position on Map, Destinations, Itineraries, Bucketlist, and Profile. The itinerary cards moved underneath it while scrolling. The shared menu opened Settings and Back returned to the itinerary library.
- The web preview verified the same header placement across all five tabs, scrolling in Destinations, and the Help menu link. Type checking, lint, 54 tests, the release scan, the staging backend check, and iOS and web exports passed.

## Explore Palawan opening layout, 23 November 2026

- The signed Android build showed the full Puerto Princesa City label beside its pin. Tapping it ran the area flight and opened a sheet with all eight category cards visible in four rows. Tapping Beaches, returning to the grid, and closing the sheet passed.
- The web fallback showed all four rows and passed the category and close interactions. Type checking, lint, 54 tests, the release scan, the staging backend check, and iOS and web exports passed.

## Destinations category layout, 23 November 2026

- The follow-up removed the Destinations search field. The signed Android build and web preview confirmed its absence in the category grid and filtered results. All eight photo tiles filled the Android content area, and area and category changes remained usable. Type checking, lint, 54 tests, the staging backend check, and iOS and web exports passed.

- A signed Android 16 emulator build showed eight photo tiles above the tab bar. The category strip stayed above search while switching to El Nido beaches and returning to the photo grid. Browse all was absent.
- Web checks verified that the tall grid filled the viewport and the short grid scrolled under the fixed category strip. Search recovery, type checking, lint, 54 tests, the release scan, read-only staging checks, and iOS and web exports passed.

## Marked reference screens, 22 November 2026

- The signed staging APK was installed on the Android 16 emulator with the existing Explorer+ demo session. The Map menu opened Help, and the trophy opened Portfolio. The wider overview showed all four pins clear of the controls. Tapping El Nido opened its area sheet, and closing it returned to the overview. In Destinations, selecting El Nido and Beaches returned Bayog Beach with the published travel time and transport. The photo count advanced, and Android Back from the itinerary picker returned to the same result. In Itineraries, the menu exposed Edit and Delete, and Add itinerary opened the form.
- Type checking, lint, formatting for the changed code, 54 tests, the release scan, read-only staging backend and discovery checks, and iOS and web exports passed. A 360-point web viewport exercised the area menu, category results, and no-results search with recovery. That local run proxied public staging catalog responses to supply the preview origin header. iOS runtime remains unverified.

## Profile and Trip Planner refinement — 21 November 2026

- The populated Profile opened the Featured Place picker from the card’s pencil and opened the destination guide from the photograph. Bucketlist and Portfolio switched with the plain selector, and their headings kept photographs in focus.
- The Android planner displayed the cover, utility actions, and tabs in one panel. Schedule, My route, and Details opened from it. The header retained visible controls at 320 dp with 1.3× text. Captures and the signed build are in ignored `artifacts/profile-planner-refinement/`.
- Typecheck, lint, formatting, 53 tests, the release scan, read-only staging checks, Android packaging and signing, and iOS/web bundle exports passed.

## Featured Place shortcut — 21 November 2026

- The signed Android 16 build showed Set as Featured Place after saving Bayog Beach to the Bucketlist. The guide confirmed the selection, Profile displayed the place, and Saved showed its labeled action. Staging confirmed the selection before the test restored the isolated demo’s original profile and collection. Captures and APK are in ignored `artifacts/featured-place/`.
- Typecheck, lint, formatting, 53 tests, the release scan, Android release packaging, iOS/web exports, and the read-only staging checks passed.

## Explorer+ membership refinement — 21 November 2026

- On the signed Android 16 build, the guest hero measured 196 dp and the three-column plan cards measured 114 dp, down from about 141 dp. Both appearances show the live offers. The 320 dp guest viewport with 1.3× text and system animations disabled used the stacked layout. Selecting the annual pass showed its term and ₱420 in native Plan details. Captures and the signed APK are in ignored `artifacts/membership-refinement/`. Before captures are in `artifacts/membership-redesign/`.
- The browser check verified live prices, savings, checked state, retained selection on Back, and the website checkout handoff. Existing staging accounts verified free and active access through the profile and private history endpoints. Expired status was exercised with a lapsed history fixture because the tested staging accounts had no ended passes.
- Android sign-in with the free Explorer demo returned to the selected annual pass and replaced the sign-in action with the signed-in flow. The active Explorer+ demo showed verified status, expanded the pass comparison, and returned to Profile.
- Typecheck, lint, formatting, 53 tests, the release scan, read-only staging checks, Android release signing and alignment, and iOS and web exports passed. The scoped Impeccable detector had no findings on the refined membership screen and surface.

## Explorer+ membership and pass review — 21 November 2026

- The signed Android 16 build displayed the guest membership page in light and dark, and carried the selected annual pass into native review with the ₱420 total. The native review showed its one-time terms and payment availability. A 320 dp window with 1.3× system text reached the stacked plan selector. Captures and the signed APK are in ignored `artifacts/membership-redesign/`.
- The signed-in Explorer+ demo showed its verified active status and could expand the collapsed pass comparison. The visible emulator returned to the demo Profile.
- The browser build displayed live prices and savings, exposed the selected radio state, preserved selection on Back, and stacked the plans at 320 px in dark mode. The review opened the configured website checkout URL. Payment submission was outside this verification.
- Typecheck, lint, formatting, 50 tests, the release scan, read-only staging, Android release signing and alignment, and iOS and web exports passed. The Frontend Design Premium static audit reported two pre-existing trip-form findings and no findings on the membership routes.

## Guest membership plans — 21 November 2026

- Staging returned three active plans through an anonymous read of the same catalog used by web checkout. The personal membership endpoint returned 401 without a session.
- The signed Android 16 build opened the plan list from both guest Profile and Profile settings. All three durations and prices were visible before sign-in. The signed APK and guest screenshots are under ignored `artifacts/guest-membership/`.
- The Explorer+ demo account showed its membership status alongside the same plan list in Profile settings.
- Typecheck, lint, formatting, 50 tests, the release scan, and read-only staging checks passed. Android release signing and alignment passed. The iOS and web bundle exports passed.

## Android itinerary save crash — 20 November 2026

- Reproduced a process crash immediately after Create itinerary on the previous signed APK. The server had already saved the record. Android’s mount log showed the button label moving out of its native container while the screen was closing.
- The shared action keeps the label container mounted when its loading state changes. The signed Android 16 build created and edited an itinerary, added one destination to Day 1, and returned to the guide in the same app process. Repeated creation returned to the planner without a restart. Staging confirmed the saved stop and test record cleanup.
- Typecheck, lint, formatting, 50 tests, the release scan, read-only staging checks, Android release signing and alignment, and iOS and web bundle exports passed. The updated signed APK is in ignored `artifacts/itinerary-crash-fix/`.

## Final interaction polish — 20 November 2026

- The signed Android 16 build opened Bayog Beach’s eight-photo gallery and passed paging, multitouch pinch, double-tap zoom and reset, zoomed panning, overlay toggling, swipe-down dismissal, and the Android Back gesture. Interrupted horizontal and vertical drags settled back to the same fitted photo.
- On the signed Android build, Canigaran Beach showed the new Reviews empty state and opened the contextual composer. A temporary four-star review appeared on the same tab after submission. It could be reopened, edited, and deleted. Staging readback confirmed cleanup.
- Android confirmed the Bucketlist selection after saving and the Portfolio selection after the move. The selected Featured Place stayed visible above the collection selector. Add to Itinerary used Canigaran Beach’s published catalog area, saved one stop on Day 1 of the temporary itinerary, and returned to the same Reviews tab. Staging readback confirmed the stop and cleanup.
- The Explorer+ demo profile rendered the collapsed badge, all six expanded interests, both collection empty states, and the permanent Featured Place. Light and dark captures include Profile and Reviews. At 320dp and 1.6× text with reduced motion, all three destination labels fit and the final Bucketlist card scrolled fully into view. Staging readback verified fixture cleanup.
- Typecheck, lint, formatting, 50 tests, the release scan, read-only staging verification, Android release bundling, and iOS and web exports passed. Android APK signing and alignment passed. iOS verification covered export only. The signed APK and current Android captures are under ignored `artifacts/final-ui-polish/`.

## Gallery, reviews, and Profile refinement — 20 November 2026

- Android 16 showed the compact Profile with the Explorer+ demo session. Repeated badge taps expanded and collapsed the six interests. Both collection tabs kept Featured Place visible, and their real empty collections showed different copy. Light and dark captures and a 1.6× text check with Reduce Motion are in ignored `artifacts/mobile-ux/`.
- The signed Android build opened Bayog Beach's eight-photo gallery. Verified horizontal paging, multitouch pinch, double-tap zoom and reset, zoomed panning, the single-tap overlay, and swipe-down dismissal back to the same guide.
- The staging review contract passed creation, readback, editing, duplicate prevention, stale-version checks, ownership checks, likes, and cleanup of the temporary review.
- On Android, Canigaran Beach's Reviews tab opened the modal composer. Back dismissed the keyboard while keeping the composer open. The temporary review saved, appeared on the same tab with its rating, remained available on tab revisit, and could be edited and deleted from the sheet. Staging readback verified deletion.
- Typecheck, lint, formatting, 50 tests, the release scan, read-only staging checks, and Android, iOS, and web bundle exports passed. Android package signing and alignment passed. iOS verification covered export only.

## Destination guide polish and web admin audit — 19 November 2026

- Inspected the live staging Admin Studio draft editor and its display settings. Description accepts formatted text and source links. Journey, transport, access points, highlights, crowd levels, cover and gallery have dedicated controls. The audit and six screenshots are in ignored `artifacts/destination-polish/admin-audit/`.
- Captured all eight representative Overviews using the Android 16 Explorer+ session and the published staging guides. The screenshots show the authored practical notes and omit absent descriptions. The gallery, sheet drag, directions, and Reviews returned to the same destination. Cowrie Island's Getting there view showed its saved starting point, departure location, and boat requirement. Android handled the saved map, Facebook, and Instagram links.
- A local browser fixture exercised the long-description disclosure, its accessibility state, source link, and a plain access note in both appearances. The sampled staging guides had no long introductions. The fixture was kept out of the app's routes and the backend.
- Inspected light and dark captures and verified a one-column fact layout at 1.6× text with Reduce Motion on Android.
- Typecheck, lint, formatting, 46 tests, the read-only staging check, the release scan, and Android, iOS, and web exports passed. iOS verification covered export only.
- The signed Android release APK supports arm64-v8a and x86_64 and passed alignment. The APK, checksum, and Overview captures are in ignored `artifacts/destination-polish/`.

## Category-adaptive destination Overview — 19 November 2026

- Verified the eight representative guides against the staging response. Checks cover category order, published wording versus structured fallbacks, empty and long descriptions, safe saved links, and different facts that share the same value.
- Android 16 rendered Mt. Magarwak, Cowrie Island, Bayog Beach, Bonton Falls, Calampinay River Lagoon, Taraw Cave, The Beach Shack, and Café Athena. Verified the expanded sheet in both appearances and scannable stacked facts at 1.6× text with Reduce Motion enabled. The gallery, drag, directions, and Reviews returned to the same guide. Android handled the saved maps, Facebook, and Instagram links.
- Typecheck, lint, formatting, 45 tests, the read-only staging check, release scan, and Android, iOS, and web exports passed. APK signing and alignment passed. The signed APK and Android captures are in ignored `artifacts/category-overview/`. iOS verification covered export only.

## Explorer+ destination names — 19 November 2026

- The website and mobile use the same staged `browse_places` projection. An Explorer+ bearer returned all 24 protected titles on the tested Puerto Princesa Beaches page. Explorer and anonymous reads retained generic titles and excluded the protected test record from title search.
- Android 16 showed real Explorer+ names in the Map shelf, full list, preview sheet, and title search. The emulator stayed signed in on the named discovery results. The signed APK and captures are under ignored `artifacts/member-discovery/`.
- Typecheck, lint, formatting, 41 tests, the release scan, read-only staging checks, and Android, iOS, and web exports passed. Android packaging, signature, and alignment passed. iOS verification covered export only.

## Traveler motion graphics — 19 November 2026

- Typecheck, lint, formatting, 40 tests, the release scan, the read-only staging check, and Android, iOS, and web production exports passed. The Android release contains all 17 traveler SVG resources.
- Android 16 rendered the six single-interest badges, the Explorer and Wildcard scenes, and the Coast & Stream preview. Bucketlist and Portfolio showed the same artwork and retained their selection controls. Changes in waterfall frames were measurable with motion enabled. The same area stayed still with Reduce Motion enabled. The draft was discarded and the original Android motion setting was restored.
- The APK signature and ZIP alignment passed. The signed APK, screenshots, and waterfall recording are under ignored `artifacts/vector-badges/`. iOS verification covered export only.

## Web typography parity — 19 November 2026

- Typecheck, lint, formatting, 40 tests, the release scan, read-only staging verification, and Android, iOS, and web production exports passed. The eight TrueType faces cover every character used in the current traveler titles.
- The signed APK rendered the Quicksand wordmark, Outfit headings, and Open Sans copy on Android 16. The traveler preferences preview showed Satisfy, Cormorant Garamond, and Barlow Condensed in their web roles. Map, Trips, Profile, native settings, and the scenic badges remained accessible. Profile rendered at 1.6 text scale. The emulator's original setting and Explorer+ profile were restored, and the preferences draft was discarded.
- APK, captures, and checksum are under ignored `artifacts/web-typefaces/`. The APK signature and ZIP alignment passed. iOS verification covered export only.

## Scenic traveler badges — 19 November 2026

- Typecheck, lint, formatting, 40 tests, the release scan, the read-only staging check, and the Android, iOS, and web exports passed. Android release packaging, signature verification, and ZIP alignment passed.
- The signed APK rendered all six scenic badges, Coast & Stream Chaser, and the saved Wildcard on the Android 16 emulator. Bucketlist and Portfolio retained their illustrated backgrounds and changed selection normally. The preferences draft was discarded after capturing the badge previews and waterfall animation.
- The signed APK, screenshots, and motion recording are under ignored `artifacts/scenic-badges/`. iOS verification covered export only.

## Traveler badge refinement — 19 November 2026

- Typecheck, lint, formatting, 40 tests, the read-only staging check, and Android, iOS, and web production exports passed. The six bundled font subsets cover every character in the current traveler title catalog.
- The signed APK updated the Explorer+ demo session on the Android 16 emulator. Profile showed The Wildcard with all six motifs. Both collection tabs displayed traveler scenery before and after switching. The preferences preview rendered coast, river, mountain, culture, food, coffee, and a coast-and-river combination. The draft was discarded and the emulator returned to the stored Wildcard profile.
- Screenshots, a river motion recording, and the signed APK are under ignored `artifacts/traveler-badges/`. Runtime checks in this pass used Android. iOS runtime and physical-device performance remain pending.

## Four-reference redesign — 19 November 2026

- Typecheck, lint, 39 tests, formatting, release scan, and Android, iOS, and web production exports passed. The read-only staging check returned four areas and eight categories. Anonymous and invalid-token profile reads both returned 401.
- The signed staging APK updated the existing Explorer+ demo installation on Android 16/API 36. It contains the embedded Hermes bundle and arm64-v8a and x86_64 libraries. Signature and 16 KB ZIP alignment checks passed. The APK, checksum, and screenshots are in ignored `artifacts/redesign/`.
- The Android phone pass confirmed live satellite tiles and the four area markers in the initial viewport, three discovery positions, destination hero paging, fullscreen handoff at photo 2 of 7, Zoom and Fit, and all three destination sheet positions. The guest media endpoint returned 404 for some nonpremium guide photos that the signed-in endpoint served. The updated Android gallery displayed the second photo through the verified session.
- Native Profile checks included selecting Featured Place on the demo account, retaining it after an APK update and tab switch, populated Portfolio, dedicated settings, light and dark appearance, and an emulated larger viewport and 1.5 text size in the first pass. The trip fixture exercised the photographic library, numbered timeline, Schedule, and Mapbox route screen. A long-press drag reordered its visits. Staging readback confirmed the notes stayed with their destinations and the scheduled time slots stayed in order.
- Staging guide responses can omit the destination area. In that case the existing add-to-itinerary route directs the traveler to the Trips discovery flow. Unsupported membership dates, route durations, fees, and ratings were left out of those displays.
- The independent Impeccable reviewer was unavailable due to the agent usage limit. The design review used actual Android captures and a manual comparison with the supplied directions. iOS runtime, physical-device frame rates, and hardware gestures remain pending. The emulator showed intermittent Android system dialogs and ADB capture timeouts during longer runs.
- Staging readback confirmed restoration of the demo account's original Featured Place and collection flags. The temporary itinerary was deleted and a follow-up read returned 404.

## Apple-inspired finish — 17 November 2026

- The standalone staging APK uses the existing local beta certificate and updated the earlier installation on the Android 16 x86_64 emulator. The release build embeds its Hermes bundle. The Android developer runtime had a startup timeout during emulator boot, so rendered checks used the standalone APK.
- Android renders showed the updated Map and category shelf, the opaque Explorer+ cover and guest access copy, Saved, light and dark Profile, Help, welcome, and sign-in. A horizontal welcome swipe advanced the replay. The demo account signed in through the email form.
- The final signed APK was installed again and its welcome headline rendered on two balanced lines in the Help replay.
- Android renders showed a populated itinerary, Schedule, the native Mapbox route, the destination guide, gallery, and Reviews. Zoom and Fit changed the photo framing and a horizontal swipe advanced the gallery. A long-press reorder persisted on staging. The stop notes moved with their destinations and the time slots stayed at their original positions.
- When the Hartman Beach guide omitted its area metadata, the new message appeared and Open Trips returned to the owned itinerary library. Staging data access and membership checks remained in the existing flows.
- At Android font scale 1.5, discovery rendered the single-column editorial list with the existing search, area selector, and tabs. The demo session was signed out and the temporary staging itinerary was removed and confirmed absent.
- Typecheck, lint, formatting, all 36 tests, the release scan, the read-only staging backend check, and the iOS and web exports passed. Archive checks verified the APK signature, embedded Hermes bundle, both native architectures, and ZIP alignment.
- Screenshots and the signed staging APK are in ignored `artifacts/apple-finish/`. iOS runtime, physical-device gesture and performance measurements, and hardware haptics still need device coverage.

## Local Android staging beta — 17 November 2026

- App source checkpoint `88ecdb3` built as a local Gradle release APK. The APK was signed with a dedicated beta key, and Android Build Tools verified its signature and ZIP alignment. It embeds the Hermes bundle and includes arm64-v8a and x86_64. Its minimum API is 24 and target API is 36. The merged permissions keep foreground location and omit background location, camera, microphone, and broad storage access. The APK and checksum are under ignored `artifacts/beta/`.
- Typecheck, lint, formatting, all 36 tests, and the release scan passed. The staging backend, discovery, and identity read checks passed.
- A clean install on `Unlock_Paradise_Beta_API36`, an x86_64 Android 16 emulator at 1080 × 2400 and 420 dpi, launched from the embedded bundle. All three welcome screens worked in airplane mode with Wi-Fi off and no ADB reverse port. Enabling the network on the Map screen recovered the live Mapbox tiles and staging categories. Guest Trips opened email sign-in. Captures are under ignored `artifacts/beta-*.png`.
- An existing staging demo account signed in through the native email form. The account session survived a forced process restart. Signing out returned Account Settings and Profile to their guest states.
- Activity Manager reported one 4.746-second cold activity launch on the emulator. Physical Android installation, physical-device performance and accessibility, and the iOS beta are pending. The iOS build was deferred while the Android beta was prepared. EAS is unlinked and the local CLI is signed out.

## S8 internal preview — 17 November 2026

- Typecheck, lint, formatting, 36 tests, the release scan, and Android, iOS, and web exports passed with Node 24.11.1 and Expo SDK 58. Expo generated the typed routes. The workflow and EAS profiles parsed locally. The production hook rejected the staging origin and invalid key types and accepted the expected shapes in a fixture.
- Read-only staging backend, discovery, and identity checks used the existing public configuration. Chromium at 390 × 844 with Reduce Motion passed a fresh welcome, guest Trips, Help links, and the merchandise entry. The browser smoke test observed zero API writes. Captures are in ignored `artifacts/s8-web-*`.
- The x86_64 Android development APK built and installed on the fresh `Unlock_Paradise_QA_API36` emulator at API 36, 1080 × 2400 and 420 dpi. The merged manifest and APK omitted camera, microphone, and broad storage permissions and kept foreground location. The system photo picker opened on that build. The app showed all three welcome slides and entered Map with live satellite tiles. The planner generated a local PDF and opened the native share sheet. Back returned to the same scrolled destination with the same measured bounds. A press-and-hold drag reordered two stops. A fresh staging read confirmed the new order, retained notes, and time slots assigned to the new positions. The temporary trips were removed. Activity Manager reported one 12.7-second cold activity launch in this development run. Physical-device performance results remain pending.
- iOS runtime, attached physical-device performance and accessibility measurements, and store-signed build and submission checks require the targets described in RELEASE.md. The shared deletion lifecycle, report delivery check, review avatar projection, and verified native purchases remain release prerequisites or deferred features according to CONTRACTS.md.
- The Android test session was signed out after the checks. The three welcome captures, including Discover from Help replay, and the Map capture are under ignored `artifacts/s8-android-*`.

## S7 reviews and secondary pages — 17 November 2026

- Typecheck, lint, formatting, 36 tests, the release scan, and Android, iOS, and web exports passed. Staging's read-only backend check passed. About, Contact, Privacy Policy, Terms, Refunds, merchandise, shopping bag, and ordering status returned HTTP 200.
- Two approved demo accounts exercised the shared review adapters on staging. The owner created, reloaded, edited, and deleted a temporary review. The other account was denied edit and delete. A duplicate and a stale edit were rejected. A second like had no extra effect, unlike restored the count, and the author's like state stayed independent. Staging used automatic approval. The pending and rejected consumer projections were exercised with fixtures. The temporary review was removed and its absence confirmed.
- Explorer and Explorer+ demo reads returned matching access levels from the account and membership APIs. The report adapter was checked with a simulated support receipt. Self-service account deletion, native purchase and restoration, third-party review photos, and an executed report delivery and moderation check remain open. See CONTRACTS.md for the shared service requirements.
- The original emulator hit storage and System UI problems. The fresh API 36 emulator used in S8 completed the native review journey with an existing demo account. It restored a draft after closing the editor, published a temporary review, edited the rating from the owner menu, and removed the review. Native report delivery, author hiding, and iOS runtime remain unverified.

## S6 trip planner — 16 November 2026

- Typecheck, lint, 33 tests, the release scan, and Android and iOS Hermes exports passed. Read-only staging checks passed for the backend, discovery and identity.
- A supplied Explorer+ demo account exercised the native API adapter against staging. It created a dated trip and added two destinations from the area catalog. Whole-day reorder kept both time slots in place, including the flexible slot, and kept each note with its destination. Cross-day append retained the moved stop's time. The populated-day delete preserved the surviving day and stop IDs, renumbered days, and reduced the end date. The same itinerary reopened through a website cookie session with the multiline note. Explorer and anonymous requests were denied. The temporary itinerary was deleted and its detail returned 404.
- The stale version attempt left the stored order and version intact. Staging timed out while returning the error for that attempt. The app has a bounded request timeout, preserves unconfirmed drafts, and revalidates the owned detail. The automated transport test exercises the normal 409 response separately.
- Android API 36 on the installed Mapbox development build exercised the empty library and its Planner tip, canceled creation, created an itinerary, added a day, searched destinations by name, selected a target day, and drew the added stop on the live map. A day change opened the unsaved-changes prompt. The global action saved a note that was visible in Schedule and in a fresh staging read. Captures and scripts are under ignored `artifacts/s6-*`.
- The Android device fixture was deleted and its absence confirmed. Automated export checks cover saved note inclusion and HTML escaping. The S8 Android check later observed the native PDF share sheet, matching result bounds after Back, and persisting drag reorder. iOS runtime, the physical-device and assistive-technology matrix, multi-card cover cycling, and transient scroll behavior during Back remain open. Cover cycling uses reachable Wi-Fi or Ethernet. The current network API lacks a signal for per-network Low Data Mode on Wi-Fi.

## S5 and authenticated regressions — 16 November 2026

- Typecheck, lint, formatting, the release scan, 31 tests, and Android/iOS bundle exports passed. Read-only staging backend and discovery checks passed.
- The supplied staging demo accounts verified the S2 password session lifecycle, including restoration, refresh and sign-out. Explorer opened an ordinary guide. Explorer+ opened a protected guide and received its media redirect. Explorer received a denial for protected media, saved collections and trip access. Google and Apple were disabled on staging. Registration and recovery email delivery remain pending.
- Demo accounts verified S5 Bucketlist save, remove and Undo, the move to Portfolio, Portfolio remove and Undo, name and featured-place persistence, rejection of malformed or stale updates, and consent restoration. A website cookie session read a profile update made through the mobile bearer client. Avatar metadata remained owner-scoped. A multipart upload produced a public approved avatar, and the existing delete endpoint removed the temporary association. That endpoint retains the uploaded object in private storage.
- A temporary Explorer+ itinerary and stop verified the S3 global note and time save against staging. A fresh read returned the multiline note and both times. Another Explorer+ account received 404. The temporary itinerary, collection changes and profile fields were cleaned up or restored.
- Android API 36 in Expo Go displayed the real Explorer+ profile and public avatar, Bucketlist photo cards, the empty Portfolio, the account settings and the system photo picker. After sign-out and an Explorer sign-in, Saved showed the membership gate. Full native photo upload, native planner editing, iOS runtime, and physical-device calibration remain pending. Private captures and local scripts are under ignored `artifacts/s5-*`.

## S4 welcome and Map help — 16 November 2026

- Typecheck, lint, formatting, release scan, and 28 tests passed. Expo exported Android and iOS Hermes bundles. The tests cover welcome progression, interrupted and stale actions, corrupt or failing storage, link deferral, isolated replay, independent guide progress, and clipped target placement.
- Chromium at 390 × 844 verified all three slides with Reduce Motion, reload mid-tour, completion and returning Map, anchored area and category tips, Skip tips persistence, Help and Map tips replay, and a fresh Trips deep link that deferred welcome. The browser blocked backend requests during the demo and observed zero API requests or business writes from it.
- Android API 36 in Expo Go verified the first launch, horizontal swipe, Android Back, explicit controls, completion, relaunch, and Help replay. The large-text pass used 1.6× text, dark appearance, and airplane mode for a cached replay. Screenshots show the essential copy and controls remaining visible.
- The Android development build with live Mapbox verified the Welcome Skip action and all four Map tips, including placement near a live marker and showing Expand the results only after a results shelf existed. A warm Trips app link interrupted Help replay and opened the signed-out Trips gate. Read-only staging backend and discovery checks passed.
- iOS runtime, release splash behavior, actual VoiceOver/TalkBack, and the full rotation and physical-device matrix remain pending. Captures and local browser and device runners are under ignored `artifacts/s4-*`.

## S3 planner kernel — 16 November 2026

- Typecheck, lint, formatting, the release scan, and 23 tests passed. Expo exported the Android and iOS Hermes bundles and the web preview. Planner tests cover authenticated page requests, owner checks, one versioned PATCH for note and time changes, stored time normalization, invalid ranges, stale versions, and chronological overlap handling.
- A loopback HTTP fixture exercised the installed Supabase Auth SDK and app API adapter. A simulated 503 preserved the original trip. One request then saved changes to two stops and a fresh GET returned both notes and the Palawan times. A simulated concurrent version change returned 409. The Explorer fixture was denied.
- Read-only staging checks passed for backend, discovery, and identity. Anonymous reads of planner library and detail each returned 401. An eligible staging account and authenticated hosted persistence remain unverified.
- An Android API 36 emulator in Expo Go opened the static Map, the guest Trips gate, and the native sign-in form. System UI and the development client hit startup timeouts across software and host rendering attempts. Expo Go became unresponsive during sign-in input. The authenticated planner, Map/detail/planner calibration, iOS runtime, physical-device performance, and assistive-technology coverage remain pending. Local fixture scripts and logs are ignored under `artifacts/`.

## Local web preview — 16 November 2026

Run `npm run web -- --localhost`. In the browser, the Map tab loaded the staging catalog, search returned Canigaran Beach, and its preview and guest destination screen opened. The sign-in screen offered a link to the website. The browser uses the static Palawan overview and stores only appearance and welcome preferences locally. Metro forwards the two public catalog endpoints from loopback without cookies or bearer tokens.

Typecheck, lint, formatting, all 20 tests, the read-only staging check, and the release scan passed.

## S2 local session verification — 13 November 2026

The owner chose to continue without a staging account. A loopback service supplied synthetic Explorer and Explorer+ sessions to the installed Supabase SDK and the app’s API client. The run used the app’s chunked session storage adapter with an in-memory backing store.

- The service rejected the first Explorer+ bearer with HTTP 401. The client refreshed once, retried the profile read, and opened the protected guide.
- A fresh SDK client restored the stored session. Sign-out cleared the session and all of its storage chunks.
- Signing in as Explorer returned that account’s profile. A request scoped to the previous owner was rejected, and the protected guide returned HTTP 403.

The service and test helpers are under ignored `artifacts/s2-local-*`. The Android emulator displayed an app-not-responding prompt during launch, and its software-rendered retry stalled during boot. The authenticated results above cover the SDK and API client. Native authenticated behavior, successful hosted login, provider callbacks, inbox delivery, and protected-media delivery remain pending.

## S2 identity and entitlement — 12 November 2026

| Check | Observed result |
| --- | --- |
| Typecheck, lint, formatting, release scan | Passed |
| Unit tests | 20 passed. Added coverage for one controlled bearer retry, cache clearing on account switch, strict callback parsing, and validation of private media redirects. |
| Read-only staging checks | `verify:backend`, `verify:discovery`, and `verify:identity` passed their public checks. Account and membership reads returned 401 for guests. Ordinary and premium guides returned 403 to guests. |
| Provider settings | Email sign-in enabled and confirmation required. Google and Apple disabled in the configured project. The registration and recovery pages returned HTTP 200. |
| Native bundles | `npm run check:bundle -- --max-workers 1` exported Android and iOS Hermes bundles. |
| Design audit | Premium strict audit had zero findings. |

On the Android 16 development client, Canigaran Beach’s guest guide opened the sign-in form. Empty input produced validation. A synthetic invalid address and password produced the staging rejection message. Back returned to the same guide and then to its retained map result. The form capture is under ignored `artifacts/s1-s2-sign-in.png`.

Registration and recovery opened Chrome’s first-run activity on the emulator. Direct GETs verified the configured website pages separately. A synthetic callback delivered to the running app opened the sign-in failure screen without rendering the supplied code. With the development client stopped, the same scheme opened the Expo development launcher. Installed-app cold callback behavior remains unverified.

`npm run verify:identity` runs the public checks by default. With `S2_TEST_EMAIL` and `S2_TEST_PASSWORD` for an existing controlled staging account in ignored `.env.local`, it checks login, session restoration, refresh, account and membership responses, an ordinary guide read, and local sign-out. No such fixture was available for this run. Successful staging sign-in, authenticated guides and private photos, real account switching, email delivery, and successful OAuth remain pending. iOS runtime remains pending.

## Apple design refinement — 11 November 2026

| Check | Observed result |
| --- | --- |
| Typecheck, lint, formatting, release scan | Passed |
| Unit tests | 16 passed |
| Read-only backend and discovery checks | Four public areas, eight categories, and 40 Puerto Princesa beach cards. Guest guide reads returned 403. No writes. |
| Native bundles | `npm run check:bundle -- --max-workers 1` exported Android and iOS Hermes bundles. |
| Design checks | Premium strict audit had zero findings. DESIGN.md lint had zero errors and the existing prose-only token warning. |

The installed development APK ran on the Android 16 emulator `Medium_Phone_API_36.0`. Live tiles and all four area markers appeared with the consolidated controls. The area chooser and beach filter opened the correct scoped shelf. Canigaran search results stayed tappable above the keyboard. Opening the destination sheet concealed the underlying browse panel, and the summary and photo gallery opened. Back restored the result. The list and all four tabs rendered. Profile switched the map to dark appearance and returned to device appearance. Screenshots are in ignored `artifacts/s1-apple-*`.

At the Android 2.0 font setting, a fresh launch opened the single-column list. Search, the area selector, photo categories, and all four tab labels were visible. The original 1.0 setting was restored.

The emulator's System UI showed a startup wait prompt on the first launch and recovered after Wait. The iOS Glass rendering, reduced-transparency runtime behavior, motion performance, and physical-device measurements remain pending. The Android run used the opaque fallback.

## Reference-led S1 redesign — 11 November 2026

The redesign reuses the installed Android development APK and the staging reader. It changes JavaScript, design tokens, and bundled artwork. It adds no native dependencies and uses the existing four native tabs.

| Check | Observed result |
| --- | --- |
| Typecheck, lint, formatting | Passed |
| Unit tests | 16 passed |
| Read-only backend and discovery checks | Four areas, eight categories, and 40 Puerto Princesa beach cards. Anonymous profiles returned 401 and guest guides returned 403. Prepared cover and opaque preview responses were WebP. No writes. |
| Design checks | Premium strict audit had zero findings. DESIGN.md lint had zero errors and the existing prose-only token warning. |
| Native bundles | `npm run check:bundle -- --max-workers 1` exported both Android and iOS Hermes bundles. |

Android testing used `Medium_Phone_API_36.0` with live satellite tiles and staging photos. Selecting Puerto Princesa City and Beaches displayed the scoped shelf and 24 loaded cards. Palawan-wide search returned the Canigaran Beach photo row above the keyboard. Tapping it opened the native sheet, and View destination opened its full public summary with the guest guide gate. Android Back restored the search and the result. Switching to the editorial list showed the Islands hero and photo categories. The Trips tab showed the planner availability state. Captures are in ignored `artifacts/s1-redesign-*`.

One development-client launch failed while initializing Expo Modules and Worklets. A retry against the warmed Metro bundle opened the app. This redesign pass did not repeat the Expo Go runtime sweep, the full large-text matrix, or physical-device measurements. iOS runtime remains pending.

## S1 discovery increment — 10 November 2026

Scope: native Mapbox area discovery, real category/search results, public cards and restricted previews, native preview/detail/gallery routes, and shared UI refinement. Guest guides and exact destination coordinates remain behind the current backend account boundary. This does not claim completion of the whole master prompt or S2 identity.

| Check | Observed result |
| --- | --- |
| Types / lint / formatting | Passed; gallery uses Reanimated's React Compiler-compatible get/set API |
| Unit tests | 16 passed, including premium redaction, photo deduplication/focal position, image-origin/width rules, guide text, and safe destination links |
| `npx expo install --check` | SDK 58 dependencies up to date; direct versions pinned |
| `npx expo-doctor` | 20/20 passed |
| `npm run verify:backend` | 4 areas, 8 categories; anonymous and invalid-bearer profile reads return 401; no mutations |
| `npm run verify:discovery` | Puerto Princesa beaches: 40 cards, 7 public; ordinary and premium guest guide requests return 403; public title search succeeds |
| Public image delivery | Public cover and opaque preview return WebP at the requested 1080 candidate, 216,190 and 386,284 bytes respectively; no runtime Supabase transform URL |
| `npm run check:release` | No credential patterns or private evidence in non-ignored files |
| Design checks | Premium strict audit: zero findings. DESIGN.md lint: zero errors, one warning because the existing native token document uses prose/tables, not YAML. Impeccable's native audit guidance excludes its browser detector; native source/layout review applies. |
| `npm run check:bundle -- --max-workers 1` | Android and iOS Hermes bundles exported successfully |
| Android x86_64 development APK | `app:assembleDebug` passed with Gradle 9.4.1, Java 17, SDK 37, NDK 27.1.12297006, and the Windows CMake init script. The 135,196,274-byte APK is at `android/app/build/outputs/apk/debug/app-debug.apk`. |
| Native Mapbox runtime | Passed on `Medium_Phone_API_36.0`, Android 16, x86_64, 1080×2400 at density 420. Live satellite tiles and four public area markers rendered with Mapbox attribution. Panning moved the viewport and tapping the Puerto Princesa City marker opened its categories. |

On `Medium_Phone_API_36.0` with Expo Go 58.0.5, the static Palawan fallback opened with real areas. Puerto Princesa City displayed photo categories and Beaches displayed 24 cards on its first page. After scrolling, Android Back from an Explorer+ preview returned to the same visible card bounds in `s1-go-before-back.xml` and `s1-go-after-back.xml`. Searching Canigaran returned one public card. Its native preview opened the destination with the live 10-minute travel time, access modes, sunrise-view amenity, and a sign-in requirement for the guide. Device checks caught an unreliable Expo Go runtime guard and an action clipped by the system navigation area. The dedicated Expo Go detection, shorter preview image, and bottom inset corrected both.

On the Android development client, choosing My location displayed the system permission dialog. Denial displayed the recovery message and kept browsing available after the fix for Android's transient background event. Canigaran search opened the preview, destination, and fitted one-photo gallery. Zoom changed the frame and Fit restored its original pixels. Back retained the search and the visible result bounds. The compared map rectangle `(0, 520)–(1080, 910)` matched before and after the detail/gallery journey, and a separate swipe changed that rectangle. Wilfredo Marquez Beach showed the missing-photo placeholder. Disabling Wi-Fi and mobile data showed the offline message and retained the loaded card. Both connections and the original font setting were restored.

Light and dark captures were inspected. At Android's 2.0 font setting, a fresh launch showed readable area rows and all tab labels. Single-column categories and search still worked. The search icon frame was enlarged to avoid glyph clipping at that setting. Changing font size while the development client was running produced Expo Router's duplicate-linking diagnostic during activity recreation. A fresh launch at 2.0 rendered without that diagnostic on screen. Dynamic configuration changes in a release build remain unverified.

Captures include `s1-android-map-light.png`, `s1-android-map-dark.png`, `s1-android-public-preview.png`, `s1-android-detail.png`, `s1-android-gallery.png`, `s1-android-large-text.png`, `s1-android-offline.png`, and `s1-android-discovery-flow.mp4`. The slower headless emulator boot restarted Android's system server before launch. The regular emulator configuration with two cores and 1,536 MB booted and ran the checks.

Evidence is private under ignored `artifacts/s1-*`. The public image transfer checks above are individual GET observations. The inspected Canigaran cover/gallery associations reference one public media ID. The app deduplicates those associations. Tile-specific failures, failed image downloads, multiple-photo swipe, pinch gestures, granted device location, authenticated guides, private galleries, entitlements, iOS runtime, physical-device budgets, screen-reader sweeps, release soak, and production URL associations remain unverified.

The first local native build hit host resource exhaustion. The constrained retry compiled Mapbox Kotlin and Java, then hit Ninja 1.10.2's Windows path limit. The Gradle build uses a short drive mapping, x86_64, two workers, and a bounded JVM. CMake still resolves some dependency sources to their physical paths. `scripts/windows-android.gradle` shortens the native output directory and caps object paths. With the app target's 245-character cap, its longest generated object path measured 243 characters. Moving the stale generated Expo plugin cache aside and disabling Gradle file watching allowed the build to reuse the other compiled libraries. Generated Android sources remain ignored. [Android Gradle CMake settings](https://developer.android.com/reference/tools/gradle-api/9.3/com/android/build/api/dsl/Cmake) · [CMake object path limit](https://cmake.org/cmake/help/v3.22/variable/CMAKE_OBJECT_PATH_MAX.html)

## Historical S0 verification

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

## Client refinements, 25 November 2026

- Type checking, Expo lint, 62 tests, read-only staging backend and discovery checks, and Expo exports for Android, iOS, and web passed.
- The x86_64 Android release built locally and installed as an update on the Android 16 emulator with the existing beta signing key. The guest signup comparison, Map category sheet and return to its grid, Browse area selection, and Browse search were exercised. The Mapbox tile fallback supplied the area choices in this run.
- The Android demo account signed in and restored after a force-stop. With Wi-Fi and mobile data disabled, the planner displayed a reconnecting state. The same account regained planner access when connectivity returned.
- The emulator verified the day hold-to-delete affordance, search before Explore options, the stop form's note field and flexible or timed controls, and PDF export opening Android's share sheet. The review field and submit action remained reachable with the keyboard visible. The planner and review checks opened forms without writing a trip change or publishing a review.
- Whole-day reorder and distance order await server support. Physical Galaxy A55 and iPhone runtime checks remain pending.

## Website Android beta 4, 25 November 2026

- The published APK contains arm64-v8a and x86_64. Android Build Tools verified its v2 and v3 signatures against the existing beta certificate and checked 16 KB ZIP alignment. Archive checks verified all 60 native libraries, including their ELF alignment, and confirmed the embedded JavaScript matches the emulator QA build.
- Android 16 accepted the APK as an update with each ABI selected. The app launched on the emulator and opened the Explorer+ demo profile. Physical Galaxy A55 installation remains pending.
- The public release downloaded all 125,231,386 bytes and matched the signed file's SHA-256. The existing website download section serves beta 4. [Website download](https://unlockparadise-staging.vercel.app/#android-app) · [GitHub release](https://github.com/ayerkhalix/unlockparadise/releases/tag/android-v0.1.0-beta.4)
- The emulator screenshots show the keyboard covering the review field on opening and the day-delete button overlapping the day label. Those layout issues are visible in beta 4.

## Loading and transitions, 26 November 2026

- Type checking, Expo lint, 67 tests, the read-only staging backend check, and iOS and web exports passed. A signed Android release with both ARM64 and x86-64 installed on the Android 16 x86-64 emulator.
- On Android, cold launches restored Map and Profile. The map restored all four area-marker positions to the same pixels after panning and relaunching. Returning from a destination guide preserved the open area sheet.
- An offline launch reused cached satellite tiles and explained that a connection was needed for area data. The four areas returned after reconnecting. The map remained usable after backgrounding and resuming and at a 900 × 1920 viewport with animations disabled.
- A separate Android emulator instance with empty app storage opened Welcome, displayed the bundled coastline offline, exposed Retry map, and restored the map when connectivity returned. With bandwidth and latency throttled, guest Membership showed its pass skeleton and then rendered all three public plans. A warmed Profile remained visible through rapid tab switches.
- Native app launches and map frames were reviewed from device recordings. Android reported 3.2 seconds for Profile, 4.6 seconds for Map, and 10.0 seconds for Map while a second emulator was running. These are emulator launch measurements, separate from tile readiness. The final signed build rendered satellite colors on the main emulator and reconnected automatically on the isolated software-rendered emulator, which showed desaturated tiles. Physical-device frame rate, memory, and iOS runtime remain unmeasured.

### Automatic map recovery

- A fresh Android install stayed offline through the map renderer's 12-second deadline and showed the bundled coastline with an automatic reconnect message. Restoring network access brought back the live map, controls, and area pins without a tap. The Puerto Princesa City pin opened its area sheet afterward.
- Type checking, Expo lint, 67 tests, the read-only staging backend check, the signed dual-ABI Android build, and iOS and web exports passed. iOS runtime remains unverified.

## Welcome and Bucketlist, 1 December 2026

- The signed local Android QA build loaded all three welcome scenes and the Nagtabon Beach account invitation with Wi-Fi and mobile data disabled. Sign in and Register opened the existing account routes. Continue as guest and Skip independently reached Map. Help replay returned to Help. Relaunch after completion returned directly to Map.
- The Explorer+ Bucketlist rendered full-width photography. Select and long press selected a saved destination and exposed the Remove action. Tapping the card opened its guide and Back returned to Bucketlist. The check did not remove or change a saved destination.
- The browser completed the guest path at 320 px and 393 px widths. Type checking, lint, 68 tests, the read-only staging backend check, and both iOS and web exports passed. The Android QA build used local Gradle overrides to disable minification and resource shrinking. iOS runtime remains unverified.

## Website Android Beta 6, 1 December 2026

- The optimized APK was generated with Android version code 6 and signed with the existing beta certificate. Android Build Tools verified the v2 and v3 signatures and 16 KB ZIP alignment. The archive passed CRC, embedded-bundle comparison, and ELF alignment checks for 30 ARM64 and 30 x86-64 libraries.
- A fresh Android 16 emulator accepted Beta 6 over the published Beta 5 and kept completed welcome progress. A separate fresh launch of Beta 6 rendered the welcome tour and both Google and Apple placeholders on the welcome and sign-in screens. Continue as guest opened Map.
- GitHub served all 125,801,291 bytes with SHA-256 `50ddda79a3224b46e450aaceb6eb74237178ac5d667f321faa69186d3cad269a`. The live homepage points to that APK. [Website download](https://unlockparadise-staging.vercel.app/#android-app) · [GitHub release](https://github.com/ayerkhalix/unlockparadise/releases/tag/android-v0.1.0-beta.6)
