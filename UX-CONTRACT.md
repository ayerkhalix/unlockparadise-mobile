# Native foundation interaction contract

- Tabs retain native selected state, platform icons, and navigation. Ordinary root launch is Map. Profile shows the active account and membership. Trips and Saved reflect the current access state and implementation availability.
- Map metadata loads from the shared public API with distinct initial, content, empty, paused/offline, and error/retry states. A failed refresh retains old content. No private data, fake map markers, or client-granted membership is shown.
- API transport confines requests to the configured origin and approved versioned paths, rejects redirects, omits browser cookies, and attaches a bearer token only for explicitly required authentication. Abort/timeout cleanup is bounded; raw server/provider error details are not displayed or logged.
- Secure session persistence chunks Unicode safely, publishes the version manifest only after complete writes, serializes same-key operations, and retains the previous confirmed session when a replacement fails. Private session data never uses the plain settings store.
- Startup performs bounded local initialization. Welcome completion is independent of authentication and remains unseen through S1; the full tour is S4. App-link classification is allowlisted and drops query credentials. S1 destination links open the guide route under the existing guest access policy; unsupported authenticated tasks retain an honest informational screen. No auth exchange or mutation is fabricated.
- Native theme selection defaults to system, persists an explicit light/dark choice, and offers returning to device appearance. A storage failure does not trap startup or expose private state.
- Auth/network lifecycle scaffolding tracks foreground/connectivity. Private queries must use `["account", userId, ...]` keys and be enabled/rendered only for that owner; session changes cancel and remove that namespace. Initial-session/refresh events preserve public observers and their loaded content. Auth screens, trusted entitlement reads, callback exchange, and cross-device authenticated verification remain S2.
- Follow the latest master prompt for downstream planning: Schedule notes are immediately visible, its adding card is absent, and reorder within a day takes the new position's time slot. These future behaviors must not be inferred from older website delivery notes.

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
- The development OAuth callback must match the stored nonce and PKCE flow, expire within ten minutes, and be consumed once. Only an account result route enters Expo Router. Raw callback values stay out of navigation state.

English interface; Palawan context. Native ScrollView/FlatList own scrolling, platform switches own appearance. No browser scrollbar/form/modal rules are transplanted into React Native. S1 does not claim account features, saved mutations, planner, welcome or purchases. Deep links are bounded and allowlisted; query credentials are discarded and current API authorization still decides access.
