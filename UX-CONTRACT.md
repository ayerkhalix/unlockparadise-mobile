# Native foundation interaction contract

- Tabs retain a selected state, platform icons, and Expo Router navigation. Ordinary root launch is Map. The Profile tab icon shows the approved profile image with a circular crop when available. Itineraries and Bucketlist reflect the current access state and implementation availability.
- Map keeps its fixed transparent header and tagline. `TabHeader` owns compact chrome on Destinations, Itineraries, Bucketlist, and Profile. It hides on downward scroll, returns on upward scroll, and stays visible with Reduce Motion. The bottom tabs stay available. The right-side menu opens Membership, Merchandise, Settings, and Help from the current tab.
- The compact header accumulates a small scroll reversal before changing direction and releases its touch target when hidden. Outside Map, the five tab labels fit their existing icon slots and expose their full names to accessibility services.
- Map metadata loads from the shared public API with distinct initial, content, empty, paused/offline, and error/retry states. A failed refresh retains old content. No private data, fake map markers, or client-granted membership is shown.
- API transport confines requests to the configured origin and approved versioned paths, rejects redirects, omits browser cookies, and attaches a bearer token only for explicitly required authentication. Abort/timeout cleanup is bounded; raw server/provider error details are not displayed or logged.
- Secure session persistence chunks Unicode safely, publishes the version manifest only after complete writes, serializes same-key operations, and retains the previous confirmed session when a replacement fails. Private session data never uses the plain settings store.
- Startup performs bounded local initialization. Welcome completion is independent of authentication and remains unseen through S1; the full tour is S4. App-link classification is allowlisted and drops query credentials. S1 destination links open the guide route under the existing guest access policy; unsupported authenticated tasks retain an honest informational screen. No auth exchange or mutation is fabricated.
- Native theme selection defaults to system, persists an explicit light/dark choice, and offers returning to device appearance. A storage failure does not trap startup or expose private state.
- A normal cold launch can restore the last bottom tab. Welcome and explicit links take precedence. Map stores a validated camera on the device after a free-browse idle event. A sheet's temporary flight does not overwrite the free-browse camera.
- Auth/network lifecycle scaffolding tracks foreground/connectivity. Private queries must use `["account", userId, ...]` keys and be enabled/rendered only for that owner; session changes cancel and remove that namespace. Initial-session/refresh events preserve public observers and their loaded content. Auth screens, trusted entitlement reads, callback exchange, and cross-device authenticated verification remain S2.
- Within-day reorder in S6 must assign the destination its new position’s time slot under the current master prompt.

## S1 canonical owners

| Capability | Owner | Behavior and source |
| --- | --- | --- |
| Destination discovery | DestinationFeed + usePlaces | Destinations and Explore Palawan share the vertical category grid and destination feed. Swipe covers horizontally or use the photo count and its accessibility actions to page. Tap the image to open the guide. |
| Area/category selection | MapFoundation + CategoryDock | The four area targets are the area selectors. The map starts full-screen. The selected area sheet appears after the camera settles, and closing it restores the previous camera. |
| Map | MapCanvas.native | Public area coordinates only; user location requested only on explicit action; no background tracking. List is a full functional fallback. |
| Preview/detail/gallery | Expo Router root Stack | Destination cards open the detail directly. The guide opens its own fullscreen gallery. Routes use stable IDs. Opening a destination retains the map, camera, filters, and active result shelf position. |
| Loading/retry | StatusPanel + Action | Contextual skeletons cover initial data reads. Delayed Paradise Compass covers actions and generic waits. Keep prior content during refresh and preserve error and offline recovery. Buttons keep busy geometry. |
| Images | PublicPhoto + publicImageUrl | Stable frames, prepared width candidates, focal positioning where provided, fitted gallery; no arbitrary origins/private media or runtime transforms. |
| Access | Anonymous API projection | Guest public summaries/photos; 403 for guides does not grant access. Premium names/media/coordinates are stripped from the native public reader. docs/DECISIONS section 7. |

## S2 account flow

- Guest Profile, sign-in, and mobile email registration use the Nagtabon Beach background. Guest Profile opens the email sign-in form directly and keeps Membership plans accessible. Returning sign-ins go back to the screen that opened sign-in after authentication or Continue as guest. Email confirmation and password recovery use the existing website flows.
- The burger menu shows Sign out to signed-in travelers. This signs out the current device and leaves the traveler on the current tab.
- Google and Apple options appear below the primary sign-in actions. Unavailable providers show disabled buttons and a short availability note.
- Once a new traveler signs in and reaches a main tab, the app opens the four-step Traveler Identity quiz if their shared preferences are pending. Completing or skipping it uses the same saved state as the website. The quiz stays available in Settings.
- The shared `/api/v1/me/` response owns verified identity and Explorer+ access. An account change cancels and removes the previous account’s queries. Protected views recheck on foregrounding and during active use. Offline or failed verification removes access to protected content.
- Verified Explorer+ users browse and search the signed-in catalog. The map shelf, result list, and preview sheet display its destination names. Browse covers use the existing public preview service and guides use the existing account media flow. Member names stay in the active account cache. The public summaries supply the fallback after losing access.
- Google works in installed builds with the app's registered callback scheme. Completion requires S256 PKCE and a matching stored nonce and flow within ten minutes. The callback is consumed once and its raw values stay out of Expo Router navigation state. First-time Google users review and accept the terms in Profile through the existing owner-verified endpoint.

## S3 planner kernel

- Trips starts in the server-paginated itinerary library. The planner opens above the library and uses the native Back stack. A verified Explorer+ owner is required for the library, the planner, and planner media. The web preview links the experience to the mobile app.
- Itinerary shows the selected day. Schedule shows every day, timed visits in chronological order, flexible visits, empty days, overlaps, and visible multiline notes. A Schedule stop links back to its editable day.
- Inline note and clock editing update in-memory drafts. Start and end are paired and saved as Palawan wall-clock values, including when the device is in another time zone. Day changes and Back prompt for Save changes, Discard, or Stay while there are valid edits.
- One Save changes action sends the original itinerary version. A failed request leaves the draft visible while account access remains verified. A conflict requires an explicit reload and discard of the draft to use the latest version. Losing verified access unmounts the private draft and clears protected query data.

## S4 welcome and Map help

- Startup reads installation-local welcome state before showing the first app screen. A fresh launch shows Discover, a relaunch resumes the last stored step, and a recognized link takes precedence. Finishing the tour offers Sign in, Register, or Continue as guest. Skip opens Map immediately. The invitation is session-only after tour completion. Profile → Help opens a separate Welcome tour instance that returns to Help.
- Welcome demonstrations use bundled public destination photographs and local presentation state. The sample itinerary does not create saved places or trip records. Continue and Back advance or return one scene at a time. Skip remains available during transitions. Reduce Motion keeps the final illustrations, and text can scroll above the fixed actions.
- Map Tips and Profile → Help open the same readable instructions for areas, categories, and destination browsing.

## S5 Profile and collections

- Bucketlist has a dedicated bottom tab. Profile links to the full Portfolio. Verified Explorer+ members can manage existing entries with Undo. Destination guides keep the Bucketlist and itinerary actions. New visit creation belongs to the GPS check-in flow.
- Profile uses its approved avatar and actual membership. Both collection previews show their accessible destinations.
- Traveler preferences use the current record version. Account settings owns review badge consent, display name changes, and a preview before profile photo upload. Account and entitlement changes clear private queries for the previous scope.

## S6 planner

- Trips opens My itineraries. The three-dot menu and long press open Edit and Delete. Delete requires confirmation. Creating, editing, deleting, adding and deleting days, and stop changes use the server's existing versioned itinerary operations. The trip selector matches the destination's area and confirms a target day before an addition.
- Itinerary and My route use Explore options as their primary action and offer Search destinations alongside it. Search is scoped to names in the itinerary’s area. Explore opens on the eight category photo cards, with unavailable categories visually disabled. Results can narrow by transport and destination assets, and the Categories chip returns to the grid. The native stack retains the results list when a guide opens.
- On an editable day, hold the reorder grip and drag a stop. Other rows move to show the insertion point, and holding close to the screen edge scrolls the day. The stop menu still offers Move up and Move down. A drop sends the complete order in one versioned action. The new positions retain their time slots and each stop retains its note. A cancelled or rejected move restores the prior order.
- The confirmed order owns the route's numbers. Stops with authorized coordinates appear on a fitted Mapbox map. The path indicates stop sequence. Schedule presents the full trip and links to the matching editable day.
- The create and edit forms accept optional multiline trip notes. Saved notes are expandable in the planner header and included in exports alongside individual stop notes. Day changes, structural changes, destinations, export and Back use the existing draft guard.
- The empty itinerary library offers an opt-in setup tip. The full planner walkthrough is available in Help → Feature tips.

## S7 reviews and secondary pages

- A verified destination guide opens Reviews. A compact menu owns Edit and Delete for the author, and Report and Hide author for other reviews. Closing an editor keeps its private draft on the device. A stale edit preserves the draft and requires a new review version.
- Reports go to the support intake. Hidden authors are scoped to the active account and device. Account Settings offers an email request for deletion.
- Help opens the existing About, Contact, and legal pages. Merchandise opens the existing catalog and shopping bag in the default browser. Membership shows a compact Guest, Explorer, and Explorer+ comparison and the lowest active price. Active membership shows the server-confirmed state and paid-through date when available.
- See plans opens checkout, where guests can select a live pass and see its total before signing in. Expo web carries the selection to website checkout. Native checkout shows purchase availability, support, and billing policies. Guests can sign in to check existing access and return to their selection. While account access is being restored or verified, show the checking or recovery state. An expired pass requires a matching membership history with a recorded end date.
- Guests and signed-in free Explorers see marked Explorer+ destination cards with a Preview action. The preview shows its approved public cover and opens plans directly. Itineraries and collections show labeled examples and the same plan entry. The free Explorer profile keeps traveler identity and uses named public destinations for recommendations, with one collection preview.

The interface uses English and Palawan local time. Native ScrollView and FlatList own scrolling. Deep links are allowlisted and current API authorization decides access.

## Reference redesign, 19 November 2026

- `SnapSheet` owns measured drag positions for discovery and destination information. It keeps Mapbox interactive outside its visible panel, allows content scrolling when expanded, and exposes an adjustable handle. Geometry is clamped to the available viewport and Reduce Motion applies to settling.
- Destination hero paging uses the actual authorized photo list. Its count follows the current page. Opening fullscreen preserves the mounted destination. At fitted scale, horizontal drags page and a downward drag dismisses. Zoomed drags move the photo. Pinch and double-tap change zoom, single tap toggles overlays, and accessibility actions page or close the gallery. The information sheet contains no duplicate photo section.
- Overview shows up to four main fact cards, credits, and highlights. Getting there owns transport, travel time, access information, and an authorized destination map. Saved external URLs open through an explicit link action. The authorized browse projection supplies missing taxonomy for ID-only links. Reviews stays in the guide sheet and uses the existing owner-scoped feed. The composer opens as a separate modal above the sheet and returns to Reviews. The sheet keeps its opaque reading surface in both appearances.
- Long authored introductions expand with Read more and retain their links when expanded. Getting there links the authorized coordinates to the destination pin and published access points. It uses the admin’s configured journey start, port, and duration fields when available. The full destination sheet follows the selected appearance.
- Profile settings owns account editing, traveler preferences, membership details, appearance, and support. Profile's content is the travel identity, two collection counts, a rotating traveler-matched photo reel, and single-card Bucketlist and Portfolio rails.
- Traveler artwork is deterministic from the existing interest record. It never adds destinations or changes interests.
- On Profile, the traveler badge toggles the interests locally and starts collapsed. The animation follows Reduce Motion. Bucketlist copy describes future visits and Portfolio copy describes past visits.
- Destination actions show the confirmed Bucketlist state and offer Add to Itinerary. At narrow widths or larger text sizes, Add to Itinerary occupies its own row. The picker uses the guide’s area and falls back to the published catalog area. The Reviews empty state offers the contextual composer when the member can write a review.
- `TravelerIdentityBadge` uses the existing names and interest bit order in Profile and the local preferences draft. It pairs live text with bundled vector scenes. All six interests produce The Wildcard and its combined scene. Missing preferences use a still Explorer scene. Motion stays within the artwork and runs briefly while the route has focus. Reduce Motion and screen readers keep the scene still. Both Profile collection tabs use the same static scene and retain their selected state and existing data scope.

## Map, Destinations, and Itineraries references, 22 November 2026

- Branded app dialogs handle confirmation, dismissal, and selection. Trip calendars and the stop clock commit only when confirmed. Device permissions and the system share flow remain system-owned.
- Bucketlist shows a paper-plane confirmation after the server accepts a save. The flight respects Reduce Motion. Select or hold a row to choose destinations for removal, and use Undo to restore the removed selection. The remaining rows stay visible during writes and background refreshes.
- The map labels Puerto Princesa City in full. The camera flies toward the selected area at the center of the map while its category sheet slides up. The scrollable sheet shows categories that have destinations in that area.
- Destinations starts with All Palawan. Its area selector uses published areas and scopes category choices and destination results. Changing areas keeps the selected category when it is available. The category strip stays above the scrolling content, and its Categories control returns to the photo grid. The grid fills the available content area and scrolls when its tiles need more room.
- Destination cards show independent travel-time and transport facts where supplied. The two outlined collection and itinerary actions use the existing flows and stack for narrow widths or large text.
- The itinerary library footer opens the same trip as the photo. The three-dot menu and long press retain Edit and Delete, with confirmation before deletion.

## Client refinements, 25 November 2026

- Browse begins with Choose area and a search action. Area cards on Map open the named area with two groups of four photo categories. The filter strip appears on selection and includes a Categories shortcut back to the tiles.
- Signup compares Guest, Explorer, and Explorer+ before opening the in-app email form or membership. Email registration uses the existing signup endpoint and requires confirmation before sign-in. Expo web opens the website registration form. Locked destination cards use the Explorer+ lock in the title position. Sign-in keeps password saving with the OS password manager. The session preference controls secure device persistence. A lost connection shows account recovery while protected reads await verification.
- Planner add opens search with Explore options available below it. Both paths confirm through the same stop form with day, flexible or paired visit times, and an optional note. Already planned destinations are disabled across days. Holding a day reveals its delete control. Moving whole days and sorting by distance require the advertised server capabilities.
- Review controls use gold stars and red selected hearts. The keyboard reduces the editor's usable height and its fields and submission remain scrollable.
