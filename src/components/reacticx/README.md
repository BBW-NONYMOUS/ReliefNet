# Reacticx (vendored)

Animated components and blocks copied from https://www.reacticx.com (MIT, (c) 2026 rit3zh)
with `npx reacticx add <name>` — see `component.config.json` at the app root.

They are source, not a dependency: edit freely. Screens should not import from
here directly; use them through the `@/components/ui` facade.

Local changes after `add` (re-apply if you `reacticx add --overwrite`):
- `StyleSheet.absoluteFillObject` -> `StyleSheet.absoluteFill` (removed in React Native 0.86).
- search-bar: Ionicons -> lucide `Search` (the app does not ship @expo/vector-icons).
- `// @ts-nocheck` on files whose Reanimated/React 19 typings disagree (runtime is fine).
- Blocks recoloured to the RELIEFNET palette from `@/theme/tokens`.
- segmented-control: measures its own width (onLayout) instead of screen width - 32;
  `getSegmentProps` / `containerProps` for testID + a11y; `hapticStyle`; no default margin.
- search-bar: rewritten as a controlled input (`value`/`onChangeText`, forwarded ref),
  colours / `cancelLabel` / `inputProps` / `reduceMotion` props; same focus motion.
- Shimmer: added the `reliefnet` preset (muted base, white sweep).
- Toast: Toaster no longer nests its own GestureHandlerRootView (the app root is one).
- Toast: `IToast.onPress` (tap acts + closes) and `accessibilityHint`; the surface announces
  title + description and uses progressbar/busy for loading.
- empty-inbox-v1: exports `InboxSkeletonStack` (the illustration alone, recolourable).
- empty-gift-v1: exports `HaloScene` (the halo rings the block styled but never drew).
- welcome-v1: RELIEFNET mesh colours, renders `logo`, `children` replace the demo actions,
  `testID`, rounded sheet, app fonts.

Skia (welcome-v1) cannot load under Jest; keep Skia-based pieces out of anything exported
from `@/components/ui`, or add a `@shopify/react-native-skia` mock to jest.setup.ts.
