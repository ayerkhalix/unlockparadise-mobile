# Native foundation interaction contract

- Tabs retain native selected state, platform icons, and navigation. Ordinary root launch is Map. Profile shows the active account and membership. Trips and Saved reflect the current access state and implementation availability.
- Map metadata loads from the shared public API with distinct initial, content, empty, paused/offline, and error/retry states. A failed refresh retains old content. No private data, fake map markers, or client-granted membership is shown.
- API transport confines requests to the configured origin and approved versioned paths, rejects redirects, omits browser cookies, and attaches a bearer token only for explicitly required authentication. Abort/timeout cleanup is bounded; raw server/provider error details are not displayed or logged.
- Secure session persistence chunks Unicode safely, publishes the version manifest only after complete writes, serializes same-key operations, and retains the previous confirmed session when a replacement fails. Private session data never uses the plain settings store.
- Startup performs bounded local initialization. Welcome completion is independent of authentication and remains unseen through S1; the full tour is S4. App-link classification is allowlisted and drops query credentials. S1 destination links open the guide route under the existing guest access policy; unsupported authenticated tasks retain an honest informational screen. No auth exchange or mutation is fabricated.
- Native theme selection defaults to system, persists an explicit light/dark choice, and offers returning to device appearance. A storage failure does not trap startup or expose private state.
- Auth/network lifecycle scaffolding tracks foreground/connectivity. Private queries must use `["account", userId, ...]` keys and be enabled/rendered only for that owner; session changes cancel and remove that namespace. Initial-session/refresh events preserve public observers and their loaded content. Auth screens, trusted entitlement reads, callback exchange, and cross-device authenticated verification remain S2.
- Within-day reorder in S6 must assign the destination its new position’s time slot under the current master prompt.

## S1 canonical owners

| Capability | Owner | Behavior and source |
| --- | --- | --- |
| Discovery/search | MapFoundation + usePlaces | Global or area-scoped server filters, 300ms debounce, immediate clearing, abortable requests, and explicit Load more. Map uses a horizontal photo shelf. The editorial list and keyboard results share the same filters and query. |
| Area/category selection | MapFoundation + CategoryDock + AreaPicker | One map panel groups the live taxonomy with the area selector and results. Area choices include All Palawan. Area change clears category and search. Android Back closes the selector, then steps back through filters and area. |
| Map | MapCanvas.native | Public area coordinates only; user location requested only on explicit action; no background tracking. List is a full functional fallback. |
| Preview/detail/gallery | Expo Router root Stack | Compact native form sheet with the title, cover, and destination action, followed by stack detail and a full-screen gallery. Routes use stable IDs. Opening a destination retains the map, camera, filters, and active result shelf position. |
| Loading/retry | StatusPanel + Action | Distinguish first load, empty, paused/offline, failed refresh and access gate; retain loaded data. Buttons keep busy geometry. |
| Images | PublicPhoto + publicImageUrl | Stable frames, prepared width candidates, focal positioning where provided, fitted gallery; no arbitrary origins/private media or runtime transforms. |
| Access | Anonymous API projection | Guest public summaries/photos; 403 for guides does not grant access. Premium names/media/coordinates are stripped from the native public reader. docs/DECISIONS section 7. |

## S2 account flow

- Sign-in is available from Profile, Trips, Saved, and the destination access gate. The sign-in modal returns to its source after authentication. Website registration and recovery use the system browser and their existing confirmation and validation.
- The shared `/api/v1/me/` response owns verified identity and Explorer+ access. An account change cancels and removes the previous account’s queries. Protected views recheck on foregrounding and during active use. Offline or failed verification removes access to protected content.
- Verified Explorer+ users browse and search the signed-in catalog. The map shelf, result list, and preview sheet display its destination names. Browse covers use the existing public preview service and guides use the existing account media flow. Member names stay in the active account cache. The public summaries supply the fallback after losing access.
- The development OAuth callback must match the stored nonce and PKCE flow, expire within ten minutes, and be consumed once. Only an account result route enters Expo Router. Raw callback values stay out of navigation state.

## S3 planner kernel

- Trips starts in the server-paginated itinerary library. The planner opens above the library and uses the native Back stack. A verified Explorer+ owner is required for the library, the planner, and planner media. The web preview links the experience to the mobile app.
- Itinerary shows the selected day. Schedule shows every day, timed visits in chronological order, flexible visits, empty days, overlaps, and visible multiline notes. A Schedule stop links back to its editable day.
- Inline note and clock editing update in-memory drafts. Start and end are paired and saved as Palawan wall-clock values, including when the device is in another time zone. Day changes and Back prompt for Save changes, Discard, or Stay while there are valid edits.
- One Save changes action sends the original itinerary version. A failed request leaves the draft visible while account access remains verified. A conflict requires an explicit reload and discard of the draft to use the latest version. Losing verified access unmounts the private draft and clears protected query data.

## S4 welcome and Map help

- Startup reads installation-local welcome state before showing the first app screen. A fresh launch shows Discover, a relaunch resumes the last stored step, and a recognized link takes precedence. Completion and Skip lead to Map. Profile → Help opens a separate Welcome tour instance that returns to Help without changing saved progress.
- Welcome demonstrations use bundled assets and local presentation state. Swipe, Back, Skip and Continue remain available independently of animation. Reduce Motion keeps the final illustrations, and text can scroll above the fixed actions.
- The tutorial controller stores Map progress separately from welcome. A hint requires an explicit start and a visible target. Route changes, backgrounding, search, and permission flows take priority. Profile → Help → Feature tips provides the instructions even when a marker or anchored hint is unavailable.

## S5 Profile and collections

- Saved uses Bucketlist and Portfolio as peers. Verified Explorer+ members can manage entries and undo a removal. Opening a destination leaves the selected collection and its scroll position mounted.
- Profile uses its approved avatar and actual membership. Only an explicit stored selection can appear as a featured place. Collection previews swipe horizontally.
- Traveler preferences use the current record version. Account settings owns review badge consent, display name changes, and a preview before profile photo upload. Account and entitlement changes clear private queries for the previous scope.

## S6 planner

- Trips opens My itineraries. Creating, editing, deleting, adding and deleting days, and stop changes use the server's existing versioned itinerary operations. The trip selector matches the destination's area and confirms a target day before an addition.
- Itinerary and My route share the Add destination card. Search is scoped to names in the itinerary's area. Explore starts with area categories and can narrow by transport and destination assets. The native stack retains the results list when a guide opens.
- The confirmed order owns the route's numbers. Stops with authorized coordinates appear on a fitted Mapbox map. The path indicates stop sequence. Schedule presents the full trip and links to the matching editable day.
- Export reads saved values for all days, including multiline notes. Day changes, structural changes, destinations, export and Back use the existing draft guard. Planner help is opt-in, only appears near eligible controls, and does not write itinerary data.

## S7 reviews and secondary pages

- A verified destination guide opens Reviews. A compact menu owns Edit and Delete for the author, and Report and Hide author for other reviews. Closing an editor keeps its private draft on the device. A stale edit preserves the draft and requires a new review version.
- Reports go to the support intake. Hidden authors are scoped to the active account and device. Account Settings offers an email request for deletion.
- Help opens the existing About, Contact, and legal pages. Merchandise opens the existing catalog and shopping bag in the default browser. Membership details show server-verified access while native purchases remain unavailable.

The interface uses English and Palawan local time. Native ScrollView and FlatList own scrolling. Deep links are allowlisted and current API authorization decides access.

## Reference redesign, 19 November 2026

- `SnapSheet` owns measured drag positions for discovery and destination information. It keeps Mapbox interactive outside its visible panel, allows content scrolling when expanded, and exposes an adjustable handle. Geometry is clamped to the available viewport and Reduce Motion applies to settling.
- Destination hero paging uses the actual authorized photo list. Its count follows the current page. Opening fullscreen preserves the mounted destination. At fitted scale, horizontal drags page and a downward drag dismisses. Zoomed drags move the photo. Pinch and double-tap change zoom, single tap toggles overlays, and accessibility actions page or close the gallery. The information sheet contains no duplicate photo section.
- Overview groups published guide content into category-ranked facts, access information, notes, credits, and highlights. Saved external URLs open through an explicit link action. The authorized browse projection supplies missing taxonomy for ID-only links. Reviews stays in the guide sheet and uses the existing owner-scoped feed. The composer opens as a separate modal above the sheet and returns to Reviews. The sheet keeps its opaque reading surface in both appearances.
- Long authored introductions expand with Read more and retain their links when expanded. Before you go uses clearer action text for verified map URLs and preserves static access notes. Getting there uses the admin’s configured journey start, port, and duration fields when available. The full destination sheet follows the selected appearance.
- Profile settings owns account editing, traveler preferences, membership details, appearance, and support. Profile's content is the travel identity, the two collection counts, permanent Featured Place, and Bucketlist/Portfolio. Only an explicit save changes Featured Place. Unavailable selected content stays unavailable.
- Traveler artwork is deterministic from the existing interest record. It never adds destinations or changes interests. Portfolio grids contain visited collection entries only.
- On Profile, the traveler badge toggles the interest chips locally and starts collapsed. The animation follows Reduce Motion. Featured Place remains above both collection tabs. Bucketlist copy describes future visits and Portfolio copy describes past visits.
- Destination collection actions show the confirmed Bucketlist and Portfolio state. At narrow widths or larger text sizes, Add to Itinerary occupies its own row. The picker uses the guide’s area and falls back to the published catalog area. The Reviews empty state offers the contextual composer when the member can write a review.
- `TravelerIdentityBadge` uses the existing names and interest bit order in Profile and the local preferences draft. It pairs live text with bundled vector scenes. All six interests produce The Wildcard and its combined scene. Missing preferences use a still Explorer scene. Motion stays within the artwork and runs briefly while the route has focus. Reduce Motion and screen readers keep the scene still. Both Profile collection tabs use the same static scene and retain their selected state and existing data scope.
