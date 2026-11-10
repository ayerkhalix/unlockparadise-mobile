# Unlock Paradise native design

## Direction and authority

The map is the main product destination. Use the existing Palawan photography, palm-lock brand mark, and navy/teal/gold identity, with native platform navigation and compact, readable controls. S1 extends the S0 foundation with real public discovery. S3 will calibrate Map Discovery, Destination Details, and Trip Planner together before scaling their patterns.

## Token ownership

`src/theme/index.tsx` is the single native token owner. It defines semantic light/dark palettes, spacing, radii, and text roles. The generated Expo demo theme/components have been retired. System typography intentionally owns S0 controls and copy; a licensed brand heading face can be calibrated later. Text scales with the operating system.

| Role | Dark | Light |
| --- | --- | --- |
| Background | #081823 | #f7f4ed |
| Surface | #102732 | #fffdf8 |
| Raised | #18333e | #e7eee7 |
| Text | #f4f4eb | #183d42 |
| Supporting text | #b4c6cb | #52696b |
| Accent | #83d9c6 | #14665f |
| Editorial gold | #dfc18a | #71511b |

Explorer is blue (#78b5f5); Explorer+ is gold (#d4a344). Destination card information panels remain white with dark ink in both themes, as the owner's deliberate brand exception. Other surfaces follow the selected theme. Appearance defaults to the device and an explicit selection persists locally.

Text roles start at 28/34 bold title, 21/28 semibold section, 16/24 body, 14/20 semibold label, and 13/19 caption. Use 20-point page gutters and a 4-point-based spacing scale; cards use continuous 16-point corners and controls 10-point corners. Native controls retain platform metrics. Targets are at least 44pt iOS/48dp Android, with labels and appropriate semantics. Do not disable font scaling or make state depend on color alone.

## Native ownership

Expo Router native tabs own Map/Trips/Saved/Profile; nested stacks own headers and Back. React Native's platform Switch owns appearance: the Expo UI labeled Switch was inspected first, but its thumb ignored taps in the tested SDK 58 Expo Go Android runtime while its label worked. The platform Switch preserves a functional, accessible native control. ScrollView owns screen scrolling and native inset adjustment. No website footer, burger drawer, floating bucketlist/cart, or custom imitation tab bar is introduced.

S0 uses no decorative entrance or ambient animation. Standard OS interaction is sufficient. Future motion and cinematic welcome must follow the master prompt's centralized, finite, interruptible motion system and reduced-motion equivalents.

Tab icons and labels use the semantic muted color when inactive and accent when selected. All four labels remain visible on Android; the system's initial inactive tint was too dark against the branded navy surface in the first native capture.

## Evidence and sources

Existing website DESIGN.md/UX-CONTRACT.md and official Expo SDK 58/native-tabs documentation were inspected. No Mobbin research or owner approval of these unfinished screens is claimed. Brand assets are byte-identical copies of the existing public favicon and Palawan illustration, with no private destination previews or archive masters.

## S1 discovery extension

Use the native stack title once, followed by compact search and horizontally scrollable area choices. The interactive map shows public area points and retains its position. The nonmodal browse panel offers photographic categories, then real photo-over-white destination cards. Category counts are backend facts; never label area points as exact destinations. At large text sizes and short landscape heights, prefer the usable list layout. The Map/List control changes space allocation without recreating browsing state.

Destination preview uses a native form sheet. Full destination information uses a native stack screen; gallery uses a full-screen modal with fitted photography, pinch zoom, bounded pan, previous/next and fit controls. Both themes preserve the white information panel and dedicated dark text. System transitions own motion; frequent selections introduce no entrance animations.

Token mapping remains runtime-owned: `palette` → `useAppTheme` → native surfaces/actions/status; `brand.photoPanel/photoInk/photoMuted` → `PlaceCard` and destination information; `spacing/radius/typography` → shared `Action`, `StatusPanel`, `PublicPhoto` and screen layout. Added photoMuted is #52696b, matching the existing light supporting-text role. No competing theme or bundled decorative font is introduced.

Reference/drift review: the prior static S0 preview remains only as an explicitly labeled Expo Go/web fallback. Existing theme and native tab ownership match the design contract. Shared Action now preserves its dimensions while busy and provides secondary/quiet emphasis; settings links now give press feedback. See docs/VERIFICATION.md for the exact native coverage; three-flow calibration remains S3.
