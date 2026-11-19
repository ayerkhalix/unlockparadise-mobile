# Traveler scenery

The eight SVG scenes in `scenes/` are drawn from vector paths. They are bundled with the app and share a 288 × 128 transparent canvas. They illustrate traveler interests. Destination photography comes from the catalog.

`scenes/motion/` holds separate SVG layers for surf, falling water, pool ripples, mountain haze, lantern light, curling heat, and rising steam. Match the base scene's view box when adjusting a layer. `TravelerVectorScene` animates the layer's position and opacity for two cycles in the focused badge. Profile collection controls and panels use the still scenes. The badges use the web nameplate typefaces from `assets/typography/`.
