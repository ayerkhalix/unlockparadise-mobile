# Unlock Paradise native design

The owner’s 11 November 2026 references set the direction for S1. Use Palawan satellite imagery as the main surface, with compact floating controls, crisp white photographic cards, navy editorial type, and lagoon accents. The second reference informs the editorial list and the other tabs. The map remains the default destination.

## Runtime tokens

`src/theme/index.tsx` owns appearance, color, radius, spacing, elevation, and the bundled editorial font. Native body and control text use the system face. `EditorialTitle` uses Adobe Source Serif 4 Semibold for screen titles, shelves, and destination names. The font loads from a bundled asset with a system serif fallback. Its upstream SIL Open Font License is in `assets/brand/SourceSerif4-LICENSE.md`. [Source Serif 4](https://github.com/adobe-fonts/source-serif)

| Role | Light | Dark |
| --- | --- | --- |
| Background | #f6f8f7 | #081a27 |
| Surface | #ffffff | #102838 |
| Raised | #e3f3f0 | #183647 |
| Ink | #10263a | #f7f8f4 |
| Supporting ink | #495e71 | #bfd1db |
| Accent ink | #087472 | #84ded6 |
| Primary action | #80ded4 | #80ded4 |

Destination information is always white with navy ink. That brand exception also applies to destination previews in dark appearance. Map controls use high-opacity surfaces with a small soft shadow for legibility over satellite detail. Gold identifies the selected map area and Explorer+ access. It carries a text or shape cue wherever it communicates state.

Use 20-point page gutters, 16-point photo cards, 24-point shelves, and pill shapes for compact controls. Icon actions occupy 48-point targets. Text scales with the system. Short and large-text layouts use the editorial list, with a single-column category grid at large text sizes.

## Screen composition

- Map fills the space above the native tab bar. The gold palm-lock, profile entry, search, area picker, and location control float at the top. A dock presents the real category taxonomy. The active category or search opens a horizontal photo shelf. Expand results opens the editorial list with the same filters. While typing, compact photo rows keep matches above the keyboard.
- The list’s cover comes from the existing public Islands category. It leads to those real results. Category grids, cards, and previews use prepared public media with focal positioning.
- Native form sheets present destination covers, names, context, and the primary action in a compact stack. The full destination uses the same editorial hierarchy and provides the fitted gallery in a native modal. Locked previews use the approved opaque cover and public projection.
- Trips, Saved, and Profile share the editorial typography, restrained surfaces, and the existing four-tab bar. Trip, collection, and account previews describe their current capabilities.

## Native ownership

Expo Router owns tabs, Back, and destination sheet transitions. The map and its results shelf stay mounted while opening a destination. Mapbox owns gestures, cartography, attribution, and the compass. The four area markers come from the public catalog. The images’ destination pins, profile identity, ratings, and itineraries illustrate future states and do not serve as data sources. The static map fallback is labeled.

React Native’s platform Switch owns appearance and respects the locally stored preference. System transitions own motion. S3 still calibrates Map Discovery, Destination Details, and Trip Planner together.

`Action` owns primary, secondary, and quiet actions. `RoundAction` owns icon buttons. `PublicPhoto` owns image requests and failure placeholders. `StatusPanel` owns loading, empty, and retry presentation. No native module changes are needed for this visual layer. See `UX-CONTRACT.md` and `docs/VERIFICATION.md` for behavior and executed checks.
