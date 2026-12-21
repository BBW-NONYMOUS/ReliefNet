# ReliefNet — Mobile Asset Pack

Original artwork for the ReliefNet app, drawn to match your reference sheet
(flat colours, dark navy outlines, rounded friendly style).

## Folders
- `svg/` — scalable source for every asset (best quality; use with flutter_svg / react-native-svg)
- `png/` — ready-made PNGs at `name.png`, `name@2x.png`, `name@3x.png`
  - brand · icons · badges · mascot · notifications · map · illustrations
- `app-icon/` — iOS `AppIcon-1024.png`, Play Store 512, Android `mipmap-*` launcher icons
  (legacy, round, adaptive foreground/background) + `ic_launcher.xml`
- `preview.png` — overview of everything

All file names are snake_case, so they also work as Android drawable names.

## Using them
**Flutter** — copy `svg/` into `assets/`, add to `pubspec.yaml`, then
`SvgPicture.asset('assets/svg/icons/icon_water.svg', width: 48)`.
For PNGs, Flutter wants `2.0x/` and `3.0x/` subfolders: rename `name@2x.png` → `2.0x/name.png`.

**React Native** — the `@2x/@3x` PNGs work as-is: `require('./png/badges/badge_first_donor.png')`.

**Android (native)** — use the PNGs, or import an SVG via Android Studio → Vector Asset
(a few SVGs use clip paths; if the import complains, use the PNG).

## Palette
| Name | Hex | | Name | Hex |
|---|---|---|---|---|
| Outline / text | #1F2D3D | | Green | #6DBE6D |
| Primary blue | #3D9BE9 | | Orange | #F5913E |
| Light blue | #A9D8F5 | | Yellow | #FFC93C |
| Pale blue (bg) | #E6F4FD | | Red (hearts) | #E8483B |

Wordmark and badge text use **Fredoka** (SIL Open Font License), converted to outlines,
so no font install is needed. Use Fredoka in the app UI to match.
