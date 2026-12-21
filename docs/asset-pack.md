# ReliefNet artwork

The supplied pack lives in `assets/reliefnet-assets/reliefnet-assets/`.
`src/assets/reliefnet.ts` registers all 46 unique PNG assets using static requires;
Metro selects the matching @2x/@3x image. SVGs remain the editable source artwork.

Use `AssetImage` for any named asset, or `ReliefArtwork` for semantic illustrations.
Both preserve proportions and accept a label when the image conveys information.
Category glyphs are shared through `Icon`; category grids use the matching tiles.

Live placements include authentication/launch branding, role illustrations, donation
items and confirmation, tracking, empty states, notification rows, and native map
pins. Existing flood/fire illustrations and real uploaded photos remain available.
Launcher, adaptive, monochrome, favicon and splash images are configured in app.json.
A new native build is required to refresh installed launcher and splash artwork.

Badges and artwork for features without live data are not shown on any screen yet. Badges are not automatically
awarded; achievement eligibility needs a product rule and backend data.
