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
  wordmark: { fontFamily: "Outfit", fontSize: "15.5px", fontWeight: 600, lineHeight: "18.3px", letterSpacing: "0.16em" }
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

The owner's four references from 19 November 2026 set the current direction. Map and destination photography fill the viewport, with information revealed through draggable panels. The trip planner uses photographic trip headers and a visit timeline. Profile showcases the traveler's identity, rotating recommendations, and two collections. Navy editorial type, lagoon accents, and real Palawan photography connect the screens.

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

`src/theme/index.tsx` supplies appearance and shared tokens. `src/theme/typefaces.ts` maps the web app's fonts to mobile roles. Outfit Semibold draws headings and the compact wordmark with its keyhole O. Open Sans draws body text, controls, and the small header tagline. The app uses system text while the bundled fonts load and if loading fails. See `assets/typography/README.md` for the source assets and licenses.

Sizes in the frontmatter describe native logical points and scale with system text settings.

## Layout

Use 20-point page gutters, 16-point photo cards, 24-point shelves, and 14-point primary actions. Teal fill identifies the primary action. Secondary actions use an opaque surface and a fine border. Navigation rows align labels and chevrons to opposite edges. Reserve capsule shapes for floating map controls and small selection icons. Icon actions occupy 48-point targets. Short screens allow vertical scrolling around paged content. Category cards switch to one column at larger text sizes. Profile caps its content area at 720 points and its Portfolio rail shows one full-width destination.

## Components

- The launcher icon uses the white Unlock Paradise mark on a full-bleed lagoon gradient. Android separates the gradient and the mark so the launcher can apply its own mask and themed treatment.
- Map keeps its fixed, transparent logo, wordmark, catchphrase, and right-side menu over satellite imagery. Destinations, Itineraries, Bucketlist, and Profile use the compact brand header. It follows scroll direction and leaves bottom navigation in place. With Reduce Motion, the compact header stays visible.
- Outside Map, the tab labels use the same bar and icon slots with readable 11sp labels and single-line fitting at narrow widths. Each tab exposes its full accessible name. Compact headers require a deliberate scroll reversal before they change direction.

- Map fills the space above the tab bar. The opening view shows the island around the four area pins with room between the pins and controls. Tips and location sit together near the bottom. After the camera reaches an area, Explore Palawan opens tall enough for the available category rows when they fit. It shows the area name and category controls above the scrolling photo grid.
- Destinations starts with the area selector, compact category strip, and a two-column photo grid. The grid fills the remaining height when it fits and scrolls on shorter screens. Destination covers page horizontally in both directions. The photo count follows the current image and also advances the gallery when tapped. Travel time and transport use their own icons above the compact Bucketlist and Add to Itinerary actions.
- Restricted discovery cards keep their approved public cover, wear a gold Explorer+ badge, and lead with Preview. The preview keeps the cover and plan action in view. Guests and free Explorers browse public cards without unavailable collection and itinerary actions.
- A destination opens directly with a paged, edge-to-edge hero and a collapsed information panel. Overview, Getting there, and Reviews expand the same panel. Nearby appears beside Reviews when the guide has nearby destinations or local recommendations. Getting there groups the travel facts and authorized pinned map. The hero opens a fitted fullscreen gallery. Bucketlist and Add to Itinerary sit below the information panel.
- Itineraries opens a library with a compact Add itinerary action. Short photographic covers show the trip title and area over the image. Trips without a cover use a calendar tile, and the footer groups dates, days, and stop counts. Each card’s menu offers Edit and Delete. In the planner, the photo, Edit trip, Export, and mode selector share one panel. Measured timeline rows make room for a held stop as it moves. Explore options opens the Destinations photo grid for the trip’s area and day.
- Bucketlist uses full-width destination photo cards with one clean title and metadata row per card. A tap opens the guide. A long press or Select reveals circular checkboxes and a single Remove action. Undo restores the removed destinations. A paper plane follows a confirmed add toward the Bucketlist tab when it is visible.
- First-run Welcome pairs real Palawan photographs with a short area and itinerary demonstration. The account invitation uses the same Outfit wordmark and keyhole mark as the map header, over a bundled Nagtabon Beach photograph. Sign in, Register, and Continue as guest remain reachable at narrow widths and large text sizes.
- Profile pairs a compact circular avatar and membership label with the display name, traveler identity, and member-since date. The compact traveler badge expands to show interest chips. Edit profile and My itineraries have secondary styling. A traveler-matched photo reel refreshes on entry. A Bucketlist and Portfolio control switches between the two horizontal single-card previews. Profile settings owns account, appearance, support, traveler preferences, and membership.
- The visible traveler badge keeps its content-based shape inside a 48dp disclosure target. Profile dates and statistic labels use the 13sp caption scale. The photo reels keep a caption scrim and render only nearby pages.
- Menus, confirmation windows, trip calendars, and the stop clock share the app’s surface, typography, and control styles. The hamburger menu opens from the right. The clock face supports hour and minute selection, AM and PM, and single-minute adjustment.
- Guest Profile opens Membership plans directly. A compact Palawan photo with a teal gradient, gold Explorer+ badge, and the existing Cormorant Garamond face introduces the pass. Terms align in three compact columns when space allows and stack for narrow screens or larger type. The annual savings and Best value share one treatment. Selected cards use both a tinted surface and an outline. The safe-area action stays visible while the benefits and policy links scroll.
- Guest Profile introduces public guides and traveler identity. Free Explorer Profile leads with exploration and named public recommendations. A compact collection shortcut with a gold Bucketlist icon follows them. Locked Itineraries, Bucketlist, and Portfolio use clearly labeled examples and a plan action. Guests also have a sign-in action.
- Guest Profile and the email form share the bundled Nagtabon Beach photograph and the teal sign-in actions. The itinerary preview uses a coastal cover and a two-stop sample. The collection preview uses two published destination photographs and readable captions. Both are bundled 640-pixel public catalog covers. [Canigaran Beach cover](https://unlockparadise-staging.vercel.app/api/media/b42dd40b-5c4a-5924-b75e-68c45d274018/?width=640&resize=contain) · [Calampinay River Lagoon cover](https://unlockparadise-staging.vercel.app/api/media/2af5fb51-7fa4-595a-bd54-7a72f2c66be8/?width=640&resize=contain)
- Pass review carries the chosen duration and price into a focused summary. Its native purchase availability appears beside the price, and guests can check an existing account from the review.
- Discover pairs a bundled Palawan photograph with a separate editorial title. Explore uses the existing island outline and a compact destination-sheet example. Plan pairs a sample save with a day schedule. Keep the Skip and Continue controls outside the scrollable illustration and copy. The three slides share the existing app colors and typography.
- Map and Profile → Help open Tips with the same instructions for areas, categories, and destination browsing.

### Native ownership

Expo Router owns tabs, Back, and destination sheet transitions. The map and its results shelf stay mounted while opening a destination. Mapbox owns gestures, cartography, attribution, and the compass. The four area markers come from the public catalog. The images’ destination pins, profile identity, ratings, and itineraries illustrate future states and do not serve as data sources. The static map fallback is labeled.

React Native’s platform Switch owns appearance and respects the locally stored preference. The native sheet and stack own their transitions. Mapbox flies into a chosen area in 2.2 seconds before Explore Palawan appears. Closing the sheet restores the previous camera. Reduce Motion uses an immediate camera update. S3 uses the existing typography and surface tokens for the planner. Approval across Map Discovery, Destination Details, and Trip Planner remains provisional pending device calibration.

`Action` owns primary, secondary, and quiet actions. `RoundAction` owns icon buttons. `PublicPhoto` owns image requests and failure placeholders. `StatusPanel` owns loading, empty, and retry presentation. No native module changes are needed for this visual layer. See `UX-CONTRACT.md` and `docs/VERIFICATION.md` for behavior and executed checks.

The Palawan reveal projects the bundled coastline into the live map's starting camera. Ocean navy comes from the satellite view and the silhouette uses the map's teal. Mapbox's first fully rendered frame begins the 370 ms fade. Area pins arrive in two batches and labels follow. The map remains mounted on tab changes. Map and area data reconnect automatically. If the map renderer needs to restart, the coastline keeps its position until tiles are ready.

Paradise Compass appears in the reserved action or status space after 180 ms. Content skeletons use the dimensions of the relevant lists, photo cards, and panels. They fade away when data arrives and keep cached content visible during refreshes. The shared loading motion tokens leave room for a future journey indicator for longer route work.

### Sheets and traveler scenery

`SnapSheet` owns the three measured positions and uses UI-thread pan translation with damped springs. Its handle supports taps and accessibility increment/decrement. Explore Palawan scrolls inside its visible detent while its header remains draggable. Destination information scrolls in its expanded position. Horizontal hero paging and native Back keep their existing owners. Springs respect the system Reduce Motion setting.

Traveler scenery follows the website's interest bit order. Each interest has its own bundled SVG scene. The first selected interest supplies the art for mixed identities. All six interests use The Wildcard scene. Absent preferences use a neutral island horizon. Profile reserves the artwork for the traveler badge and empty states, with plain collection headings above the destination photographs.

`TravelerIdentityBadge` renders the same scene on Profile and in the preferences preview. A wide pill holds the title on its dark side and the illustrated subject on the right. The web nameplate roles apply here too. Satisfy draws the coast, river, and coffee titles. Barlow Condensed Semibold draws mountain titles and The Wildcard in uppercase. Cormorant Garamond Semibold draws culture and food titles. The neutral label uses Outfit. Separate SVG layers animate surf, falling water, mountain haze, lantern light, and steam. Other combinations retain their established names and borrow the secondary interest's color at the edge. The title stays still. The artwork also stays still when the route loses focus, Reduce Motion is active, or a screen reader is in use.

Bucketlist and Portfolio tabs share a frame with the selected collection preview. The active tab uses a filled icon chip, stronger text, and an accent underline. The collection link sits beneath the preview.

### Destination Overview

The eight-category reference pairs one compact reading sheet with the real photo gallery. Keep the photograph and sheet controls in their current positions. Inside Overview, use Outfit headings and fact values, Open Sans body copy, and a raised band for Before you go. The order of facts follows the destination category. Local vector accents sit beside the title or highlights. Give the text the full width at large sizes.

Use only the published guide, explicit links, and catalog fields. The Description editor provides authored prose, lists, and links. Excerpt is an optional text fallback. Longer introductions expand with Read more. Group access, transport, and tips in Before you go, and use action labels for verified saved map URLs. Place saved social links in Connect with this place. Getting there displays configured journey legs and transport durations alongside the existing waypoints. An empty section is omitted. Reviews uses a virtualized list inside the sheet and a separate modal for writing or editing.

Profile collapses the traveler interests behind the existing identity badge. Keep the saved identity and its scenery visible, and reveal real interest chips on tap. The traveler-matched reel sits above both collection previews. Bucketlist looks ahead to future trips, while Portfolio describes places the traveler has visited.
