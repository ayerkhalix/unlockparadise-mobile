---
name: Unlock Paradise
description: Native Palawan discovery and travel planning.
colors:
  paper: "#f6f8f7"
  surface: "#ffffff"
  mint: "#e3f3f0"
  ink: "#10263a"
  muted: "#495e71"
  lagoon: "#087472"
  night: "#081a27"
  night-surface: "#102838"
  night-raised: "#183647"
  night-ink: "#f7f8f4"
  night-muted: "#bfd1db"
  night-accent: "#84ded6"
  night-action: "#80ded4"
  night-on-action: "#082733"
typography:
  display: { fontFamily: "Outfit", fontSize: "32px", fontWeight: 600, lineHeight: "38px", letterSpacing: "-0.65px" }
  title: { fontFamily: "Outfit", fontSize: "26px", fontWeight: 600, lineHeight: "32px", letterSpacing: "-0.45px" }
  section: { fontFamily: "Outfit", fontSize: "22px", fontWeight: 600, lineHeight: "27px", letterSpacing: "-0.35px" }
  card: { fontFamily: "Outfit", fontSize: "18px", fontWeight: 600, lineHeight: "22px", letterSpacing: "-0.2px" }
  body: { fontFamily: "Open Sans", fontSize: "16px", lineHeight: "24px" }
  label: { fontFamily: "Open Sans", fontSize: "14px", fontWeight: 600, lineHeight: "20px" }
  caption: { fontFamily: "Open Sans", fontSize: "13px", lineHeight: "19px" }
  wordmark: { fontFamily: "Quicksand", fontSize: "19px", fontWeight: 500, lineHeight: "24px" }
rounded: { control: "14px", card: "16px", sheet: "24px", pill: "999px" }
spacing: { xs: "4px", sm: "8px", md: "12px", page: "20px", lg: "24px", xl: "32px", xxl: "48px" }
components:
  action-primary:
    backgroundColor: "{colors.lagoon}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "8px 20px"
  action-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.lagoon}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  information-sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
---

# Unlock Paradise native design

The owner's four references from 19 November 2026 set the current direction. Map and destination photography fill the viewport, with information revealed through draggable panels. The trip planner uses photographic trip headers and a visit timeline. Profile showcases the traveler's identity, permanent Featured Place, and two collections. Navy editorial type, lagoon accents, and real Palawan photography connect the screens.

## Overview

Use actual Palawan imagery for the places travelers discover, save, and plan around. Let the photo or map set the context, then reveal useful details and actions in a readable panel.

## Colors

| Role | Light | Dark |
| --- | --- | --- |
| Background | #f6f8f7 | #081a27 |
| Surface | #ffffff | #102838 |
| Raised | #e3f3f0 | #183647 |
| Ink | #10263a | #f7f8f4 |
| Supporting ink | #495e71 | #bfd1db |
| Accent ink | #087472 | #84ded6 |
| Primary action | #087472 | #80ded4 |

The full destination information sheet uses opaque white and navy ink in light appearance and opaque navy with light ink and mint accents in dark appearance. Discovery preview cards keep their photographic white-panel styling. Map search and utilities use regular native Liquid Glass when available and opaque surfaces when the system requests reduced transparency or glass is unavailable. Gold identifies the selected map area and Explorer+ access alongside text or shape cues. [Apple on Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/) · [Expo GlassEffect](https://docs.expo.dev/versions/v58.0.0/sdk/glass-effect/)

## Typography

`src/theme/index.tsx` supplies appearance and shared tokens. `src/theme/typefaces.ts` maps the web app's fonts to mobile roles. Outfit Semibold draws headings, Open Sans draws body text and controls, and Quicksand Medium draws the wordmark. The app uses system text while the bundled fonts load and if loading fails. See `assets/typography/README.md` for the source assets and licenses.

Sizes in the frontmatter describe native logical points and scale with system text settings.

## Layout

Use 20-point page gutters, 16-point photo cards, 24-point shelves, and 14-point primary actions. Teal fill identifies the primary action. Secondary actions use an opaque surface and a fine border. Navigation rows align labels and chevrons to opposite edges. Reserve capsule shapes for floating map controls and small selection icons. Icon actions occupy 48-point targets. Short and large-text layouts use the editorial list, with a single-column category grid at large text sizes. Profile caps its content area at 720 points and its Portfolio falls back to one column below 360 points or at 1.4× text size.

## Components

- Map fills the space above the native tab bar. The brand masthead sits above search, the list toggle, and location. Area, category, and results share a draggable panel with collapsed, intermediate, and expanded positions. Expand results opens the editorial list with the same filters. While typing, compact photo rows keep matches above the keyboard. Beaches is the initial category.
- The editorial list uses the real Islands cover and a grid of the remaining categories. Category grids, cards, and previews use prepared public media with focal positioning.
- The native preview sheet requests up to the prepared 640-pixel public cover. The full destination opens with a paged, edge-to-edge hero and a collapsed information panel in the selected appearance. Overview, Getting there, and Reviews expand the same panel. The hero opens a fitted fullscreen gallery with a dark image stage, a close control, and a page count. The bottom action group presents Bucketlist and Portfolio alongside the primary Add to Itinerary action, which sits on its own row at narrow widths or larger text sizes. Locked previews use the opaque public cover.
- Trips opens a library of photographic itinerary cards with dates, day counts, and stop counts. A photo banner leads into the view selector and dated day choices. The timeline groups each numbered stop with its visit time, duration, photo, location, and editing controls. Schedule keeps notes and overlap labels visible. Add destination and Save changes reserve space at the bottom.
- Saved retains its collection operations and separate feature and remove controls. Profile pairs the real avatar and display name with the derived traveler title, actual interests, and membership badge. Its only statistics are Bucketlisted and In Portfolio. Featured Place stays above the two-tab selector, including when no selection is available. Bucketlist uses large photograph cards and Portfolio uses a two-column grid that becomes one column at large text sizes. Account, appearance, support, traveler preferences, and membership details live in Profile settings.
- Discover pairs a bundled Palawan photograph with a separate editorial title. Explore uses the existing island outline and a compact destination-sheet example. Plan pairs a sample save with a day schedule. Keep the Skip and Continue controls outside the scrollable illustration and copy. The three slides share the existing app colors and typography.
- Map offers a quiet Map tips action with the area selector. A selected hint uses an opaque card above the map shelf, positioned from the target’s current geometry. Profile → Help provides the same instructions as text.

### Native ownership

Expo Router owns tabs, Back, and destination sheet transitions. The map and its results shelf stay mounted while opening a destination. Mapbox owns gestures, cartography, attribution, and the compass. The four area markers come from the public catalog. The images’ destination pins, profile identity, ratings, and itineraries illustrate future states and do not serve as data sources. The static map fallback is labeled.

React Native’s platform Switch owns appearance and respects the locally stored preference. The native sheet and stack own their transitions. Mapbox eases to a chosen area or the user’s location in 300ms and moves immediately when Reduce Motion is enabled. S3 uses the existing typography and surface tokens for the planner. Approval across Map Discovery, Destination Details, and Trip Planner remains provisional pending device calibration.

`Action` owns primary, secondary, and quiet actions. `RoundAction` owns icon buttons. `PublicPhoto` owns image requests and failure placeholders. `StatusPanel` owns loading, empty, and retry presentation. No native module changes are needed for this visual layer. See `UX-CONTRACT.md` and `docs/VERIFICATION.md` for behavior and executed checks.

### Sheets and traveler scenery

`SnapSheet` owns the three measured positions and uses UI-thread pan translation with damped springs. Its handle supports taps and accessibility increment/decrement. Scrolling takes over in the expanded position. Horizontal hero paging and native Back keep their existing owners. Springs respect the system Reduce Motion setting.

Traveler scenery follows the website's interest bit order. Each interest has its own bundled SVG scene. The first selected interest supplies the art for mixed identities. All six interests use The Wildcard scene. Absent preferences use a neutral island horizon. The same artwork supplies Profile accents, collection headers, statistics, and empty states, behind high-contrast labels and outside touch handling.

`TravelerIdentityBadge` renders the same scene on Profile and in the preferences preview. A wide pill holds the title on its dark side and the illustrated subject on the right. The web nameplate roles apply here too. Satisfy draws the coast, river, and coffee titles. Barlow Condensed Semibold draws mountain titles and The Wildcard in uppercase. Cormorant Garamond Semibold draws culture and food titles. The neutral label uses Outfit. Separate SVG layers animate surf, falling water, mountain haze, lantern light, and steam. Other combinations retain their established names and borrow the secondary interest's color at the edge. The title stays still. The artwork also stays still when the route loses focus, Reduce Motion is active, or a screen reader is in use.

The Bucketlist and Portfolio buttons each show the same scene drawn from the traveler’s interests. The selected button adds an accent outline and stronger text. At large text sizes on narrow phones the buttons stack so the labels can stay readable.

### Destination Overview

The eight-category reference pairs one compact reading sheet with the real photo gallery. Keep the photograph and sheet controls in their current positions. Inside Overview, use Outfit headings and fact values, Open Sans body copy, and a raised band for Before you go. The order of facts follows the destination category. Local vector accents sit beside the title or highlights. Give the text the full width at large sizes.

Use only the published guide, explicit links, and catalog fields. The Description editor provides authored prose, lists, and links. Excerpt is an optional text fallback. Longer introductions expand with Read more. Group access, transport, and tips in Before you go, and use action labels for verified saved map URLs. Place saved social links in Connect with this place. Getting there displays configured journey legs and transport durations alongside the existing waypoints. An empty section is omitted. Reviews uses a virtualized list inside the sheet and a separate modal for writing or editing.

Profile collapses the traveler interests behind the existing identity badge. Keep the saved identity and its scenery visible, and reveal real interest chips on tap. Featured Place sits above the collection selector with its own scenery when empty. Bucketlist looks ahead to future trips, while Portfolio describes places the traveler has visited.
