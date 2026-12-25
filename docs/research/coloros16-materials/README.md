# ColorOS 16 Material Analysis and DesktopGo Implementation Plan

Archived: 2026-11-11. Status: **Light mode changed to blurred wallpaper blended with semi-transparent light gray per the explicit reference; dark mode subsequently removed brightness compression after translucency feedback, changing to blurred wallpaper blended with semi-transparent near-black.** Reference images are for visual direction only and do not claim completed real-device visual alignment. Notification-style material remains a candidate. The archived reports and evidence preserve the analysis-time snapshot; the current algorithm and adaptation parameters are in [Soft-Mist Implementation Record](../../coloros-folder-material.md).

This directory holds the complete analysis for this round, key excerpts of native code and resources, and an implementation plan based on DesktopGo's existing structure. Folders, app icons, notifications, Control Center, and COUI cards are analyzed separately, to avoid misapplying parameters from one surface to another.

## Reading Order

| Document | Content |
| --- | --- |
| [Analysis Summary Report](analysis.md) | Material categories, day/night recipes for folders and notifications, numerical comparisons, notification states, and differences from the current project |
| [Desktop Item Report](launcher.md) | App-icon dark redraw, complete folder blur and ordinary background, service and shader responsibilities, conditional highlights, expanded state, and Dock |
| [System Card Report](systemui.md) | QS four-step recipe, SystemUI's own shader, FluidGlass resource skins, COUI dark cards, and switch conditions |
| [Implementation Plan](implementation-plan.md) | Target selection, module responsibilities, blending algorithm, texture and fallback, implementation order, verification, and acceptance requirements |
| [Current Soft-Mist Implementation Record](../../coloros-folder-material.md) | Current light/dark adaptation algorithm, platform boundaries, and verification results by phase |

## Most Important Conclusions

1. ColorOS does not have a "unified soft-mist recipe" that can be reused unconditionally across all surfaces.
2. The Launcher folder's complete dark material is MIX → OVERLAY; SystemUI ordinary notifications use two sets of panel and card recipes, including LUMINOSITY, which substantially constrains background brightness.
3. Ordinary app icons' dark-black base images, COUI black-base cards, and the folder's ordinary black fallback layer belong to different paths.
4. top/bottom layer is a blending-layer name, not a fixed vertical gradient; highlight strokes are conditional and should not be added by default as a permanent white frame.
5. At analysis time, DesktopGo's light-mode mist color and vertical gradient added after native blending were removed; light mode now blends blurred wallpaper directly with semi-transparent light gray, without stacking the native recipe. Shared texture, 32 CSS px blur, and unified folder/Dock/search material remain platform or product adaptations.
6. This round did not obtain the user's phone runtime state, so it cannot promise to explain the unique cause of that phone's "darker" folder, nor declare real-device visuals fully consistent.

## Project Evidence

| File | Purpose |
| --- | --- |
| [Desktop Evidence Excerpt](evidence/launcher.md) | Launcher classes, icon loading, folder parameters, background layers, strokes, and Dock reference context |
| [System Card Evidence Excerpt](evidence/systemui.md) | Notifications, QS, COUI, shader, and resource reference context |
| [DesktopGo Status Excerpt](evidence/desktopgo.md) | Color conversion, texture generation, and CSS reference context at archival |
| [Sources and Hash Inventory](evidence/sources.json) | SHA-256 values for the three original reports, complete file SHA-256 values for 62 source files, original paths, original reference lines, and excerpt ranges |

The three reports retain their complete analysis text; source links now point to in-project excerpts. The main evidence no longer depends on external directories on this machine. Excerpts preserve original line numbers, with only trailing whitespace normalized for display, to facilitate checking against complete source files; they are not complete decompiled copies. Source hashes are always based on the original file's complete bytes. Original paths, original Evidence IDs, and tool warnings in the reports are retained for traceability; complete APKs, resource media, or all REA JSON were not copied into the repository.

Original materials root: `D:/Project/other/ColorOS16/analysis`. Additional targeted decompilation is in this project's ignored directory `build-script/coloros-*-20261111`. Other machines need not own these directories to read the reports and archived excerpts, but re-decompiling or confirming methods outside the excerpts still requires obtaining the corresponding original materials.

## Evidence Identity and Interpretation Boundaries

- Firmware: OnePlus PKR110, `PKR110_16.0.9.401(CN01)`; not an unconditional conclusion for all ColorOS 16 devices.
- OplusLauncher: 16.6.13, SHA-256 `3b023e0211f8660988ff1cf7bb4c37129e07d3ce506e8047f8542fbfa64ba3cf`.
- SystemUI: 16.99.12, SHA-256 `376e29fe98139720c8d696cfdc0f48d9c3494ed92cecbfcfb0323e33d6fb86e2`.
- Native 8-bit color values use Android AARRGGBB; they must not be used directly as CSS RRGGBBAA.
- Numerical vectors are formula calculations under specified inputs and steps, not screenshot sampling or device measurements.
- Saved source is static tool output; it does not prove the user's device's current switches, wallpaper inputs, all overlays, BlurService kernel, or final display color management.

The archival phase modified only documents. Subsequently, per user request, the Launcher baseline was implemented, then dark mode was adjusted according to user feedback and visual references; see the implementation record. No commit was created or staging area changed. User-provided images were used only as visual references; no application or background service was started, and screenshots, pixel comparison, or image regression are not used as verification methods.
