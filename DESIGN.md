# Unlock Paradise native design

The owner’s references set the direction for S1, and the Apple design refinement makes the map and real Palawan photography the most prominent surfaces. Use compact controls, white destination information, navy editorial type, and lagoon accents. The map remains the default destination.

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
| Primary action | #087472 | #80ded4 |

Destination information is always white with navy ink, including destination previews in dark appearance. Map search and utilities use regular native Liquid Glass when available and opaque surfaces when the system requests reduced transparency or glass is unavailable. Reading surfaces stay opaque. Gold identifies the selected map area and Explorer+ access alongside text or shape cues. [Apple on Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/) · [Expo GlassEffect](https://docs.expo.dev/versions/v58.0.0/sdk/glass-effect/)

Use 20-point page gutters, 16-point photo cards, 24-point shelves, and 14-point primary actions. Teal fill identifies the primary action. Secondary actions use an opaque surface and a fine border. Navigation rows align labels and chevrons to opposite edges. Reserve capsule shapes for floating map controls and small selection icons. Icon actions occupy 48-point targets. Text scales with the system. Short and large-text layouts use the editorial list, with a single-column category grid at large text sizes.

## Screen composition

- Map fills the space above the native tab bar. Search, the list toggle, and location fit in one row. Area, category, and results share one panel. Expand results opens the editorial list with the same filters. While typing, compact photo rows keep matches above the keyboard.
- The editorial list uses the real Islands cover and a grid of the remaining categories. Category grids, cards, and previews use prepared public media with focal positioning.
- The native form sheet puts the name, area, and close control above the destination photo and action. It requests up to the prepared 640-pixel cover, so a shelf and preview can reuse the same image. The full destination includes the fitted gallery in a native modal. Locked previews use the opaque public cover.
- Trips opens a compact itinerary library. Trip details use the editorial title, a grouped view selector, and scrollable day choices. A stop's number sits with its photo to give the destination name and time more room. Schedule uses stronger day headings, visible notes, and a readable overlap label. Save changes sits in a bottom panel that reserves space in the layout.
- Saved uses neutral labels with an accent underline for the selected collection and compact photo cards with separate feature and remove controls. The controls wrap below the card at large text sizes. Profile pairs the real avatar with an overlapping membership label, the traveler title, and horizontal collection previews.
- Discover pairs a bundled Palawan photograph with a separate editorial title. Explore uses the existing island outline and a compact destination-sheet example. Plan pairs a sample save with a day schedule. Keep the Skip and Continue controls outside the scrollable illustration and copy. The three slides share the existing app colors and typography.
- Map offers a quiet Map tips action with the area selector. A selected hint uses an opaque card above the map shelf, positioned from the target’s current geometry. Profile → Help provides the same instructions as text.

## Native ownership

Expo Router owns tabs, Back, and destination sheet transitions. The map and its results shelf stay mounted while opening a destination. Mapbox owns gestures, cartography, attribution, and the compass. The four area markers come from the public catalog. The images’ destination pins, profile identity, ratings, and itineraries illustrate future states and do not serve as data sources. The static map fallback is labeled.

React Native’s platform Switch owns appearance and respects the locally stored preference. The native sheet and stack own their transitions. Mapbox eases to a chosen area or the user’s location in 300ms and moves immediately when Reduce Motion is enabled. S3 uses the existing typography and surface tokens for the planner. Approval across Map Discovery, Destination Details, and Trip Planner remains provisional pending device calibration.

`Action` owns primary, secondary, and quiet actions. `RoundAction` owns icon buttons. `PublicPhoto` owns image requests and failure placeholders. `StatusPanel` owns loading, empty, and retry presentation. No native module changes are needed for this visual layer. See `UX-CONTRACT.md` and `docs/VERIFICATION.md` for behavior and executed checks.
