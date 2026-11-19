# Traveler scenery

The bundled `palawan-scenes.png` atlas was generated for Unlock Paradise with OpenAI ImageGen on 19 November 2026. The PNG stores the original generation prompt in a text metadata field. It is decorative artwork for profile and collection surfaces.

The six scenes show shorelines, rivers, mountains, local waterfronts, food and coffee, and a neutral island horizon. Selection follows the existing travel interest bit order through `resolveTravelerTheme`. Food and coffee share a scene. Missing preferences use the neutral scene. No artwork is generated or fetched while the app runs.

The eight badge scenes in `badges/` come from one original ImageGen atlas created for this app. The atlas was generated as a 1536 × 1024 image with two columns and four rows. The rows contain coast and waterfall, mountain and village, food and coffee, then Wildcard and neutral. Each JPEG is an exact 768 × 256 crop compressed for local use. These scenes are decorative illustrations. They do not identify catalog destinations.

The three badge fonts in `fonts/` are bundled Latin subsets, renamed for the app. Each includes its upstream SIL Open Font License. The other scenic badges reuse the bundled Source Serif 4. The upstream files come from the [Google Fonts repository at revision `5bd87df`](https://github.com/google/fonts/tree/5bd87dfc525c8a0d1d8529d3684716e00c3fc59a/ofl).

| Badge font | Upstream face |
| --- | --- |
| River | Lora Medium Italic |
| Culture | Cormorant Garamond Bold |
| Food | Fraunces Semibold, optical size 24, softness 65, wonk 1 |
