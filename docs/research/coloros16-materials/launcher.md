# Desktop Icon, Folder, and Dock Light/Dark Material Deep Dive

> In-project archive: 2026-11-11. Original report from `D:/Project/other/ColorOS16/analysis/launcher-material-deep-findings-20261111.md`; the body preserves the investigation-time conclusions and limitations, and source links now point to in-project evidence excerpts with original line numbers. "This round" in the historical context refers to the analysis phase; this archive did not implement material changes. See [README](README.md) for the reading entry, and [Implementation Plan](implementation-plan.md) for the subsequent plan.

Date: 2026-11-11. Static analysis only; no modification of DesktopGo materials or any product code, and no phone system, DesktopGo, browser, or screenshot testing was started.

## Scope and Identity

The analysis target is OplusLauncher 16.6.13 on the current firmware; this round recomputed the APK SHA-256 as `3b023e0211f8660988ff1cf7bb4c37129e07d3ce506e8047f8542fbfa64ba3cf`, consistent with the existing record. Ordinary JADX output and existing REA Evidence are treated separately; new content this round has no REA Evidence ID and does not claim runtime observation.

Conclusion: **The dark redraw of ordinary app icons, the wallpaper-blurred material of folder icons, the opened folder's content background, and the phone Dock are not one unconditionally generic material.** Ordinary icons do have a near-black background generation path; the folder's complete dark material uses MIX + OVERLAY in the ordinary branch found, not an additional pure-black layer. "Some system card is darker" does not imply the folder should use the same black opacity.

## 1. Ordinary App Icons: Independent Icon Assets and Dark Background Generation

`LauncherIconConfig.isDarkModeIcon` judges from icon configuration; it does not uniformly turn all desktop surfaces black. [LauncherIconConfig.java:201](evidence/launcher.md#source-019)

`BuildInThemeIconLoaderFactory.assembleDrawable` first resolves the icon style foreground/background; when `isDarkRedraw` is satisfied, it switches to the night foreground and generates a night base image; NightShadow also has an independent base-image branch. [BuildInThemeIconLoaderFactory.java:218](evidence/launcher.md#source-040)

| Branch | Color (written uniformly as Android ARGB) | Trigger/meaning | Direct code evidence |
| --- | --- | --- | --- |
| Ordinary icon dark redraw | `#FF383838` → `#FF151515` | `theme == 2`, icon dark switch on, and system in dark; uses `rec_night` foreground and generated linear-gradient background | [Condition:2400](evidence/launcher.md#source-039), [Color constants:83](evidence/launcher.md#source-039), [Call:73](evidence/launcher.md#source-040) |
| NightShadow icon theme | `#FF0F0F0F` | `theme == 7` and default theme resource; not a synonym for "system night mode" alone | [Condition:2434](evidence/launcher.md#source-039), [Call:77](evidence/launcher.md#source-040) |
| Ordinary daytime icon | Each app/theme's own foreground and background | The current loader loads from resource paths; not a global white mist overlay | [Load:238](evidence/launcher.md#source-040) |

[StylePrefixAdapter.java:32](evidence/launcher.md#source-038) explicitly sets the night foreground name to `rec_night`. `createBg` creates a `GradientDrawable`, sets a linear gradient, uses `setColor` for single-color arrays and `setColors` for multiple colors; the method does not explicitly set a gradient direction, and this document does not promise the on-screen gradient direction from this. [UxIconLoaderUtil.java:2804](evidence/launcher.md#source-039)

OS16 icon root recognition and `hdpi` selection are confirmed by path code, and the actual firmware also has the corresponding resource tree; this is not a guess of functionality based only on filenames such as `darkrectangle`. [UxIconResPathUtil.java:16](evidence/launcher.md#source-041)

Boundary: this proves a specific built-in transformed-icon loading path. Third-party original icons, online themes, monochrome icons, dynamic icons, and missing-resource fallbacks were not each fully traced. One overload of `loadUxIcon` had a JADX type-inference failure, so complete coverage of all icons is not claimed; the short methods and constants cited in the table have complete output.

## 2. Folder Icons: Complete Material and Ordinary Base Color Must Be Distinguished

`OplusPreviewBackground.initBgDrawable` creates a blurred background when new blur is supported, otherwise uses an ordinary drawable. [OplusPreviewBackground.java:732](evidence/launcher.md#source-032)

Support conditions include the system material switch, whether the BlurService package exists, and device capability tiers; APK presence alone cannot judge whether the user's phone runs this branch. [OplusBlurProperties.java:350](evidence/launcher.md#source-022)

Complete-material initialization uses `setBlurParams(800, mode, blendColor, mixColor)`. 800 is a vendor blur parameter whose physical unit is unverified; it must not be treated as CSS 800px or a known sigma. [OplusPreviewBackground.java:263](evidence/launcher.md#source-032)

| Theme/wallpaper branch | blendColor / A (Android ARGB) | mixColor / B (Android ARGB) | Blending order |
| --- | --- | --- | --- |
| Light, ordinary wallpaper | `#3D2E3033` (23.9% dark gray) | `#FF37393E` (100% blue-gray) | MIX(A) → DODGE_BG(B) |
| Light, bright wallpaper | `#1A000000` (10.2% black) | `#00000000` (transparent) | MIX(A) → DODGE_BG(B), second step alpha 0 |
| Dark, ordinary wallpaper | `#33999999` (20% gray) | `#A3737373` (63.9% gray) | MIX(A) → OVERLAY(B) |
| Dark, bright wallpaper | Same as above | Same as above | Same as above |

Parameters come directly from [BlurMaterialColor.java:10](evidence/launcher.md#source-018). [OplusBlurProperties.getBlurColorParams](evidence/launcher.md#source-022) selects mode 3/4 from the system theme, then the wallpaper branch. The `isExtremeDark` parameter is not consumed in the current decompiled body of that method; no "extra black for extremely dark wallpaper" rule should be invented from the parameter name.

Ordinary phone folder base colors / no-blur fallbacks are:

| Condition | Android ARGB | Meaning and source |
| --- | --- | --- |
| Light, bright wallpaper | `#66A6A6A6` | 40% medium gray, [values/colors.xml:2379](evidence/launcher.md#source-006) |
| Light, ordinary/dark wallpaper | `#66E0E0E0` | 40% light gray, [values/colors.xml:2380](evidence/launcher.md#source-006) |
| Dark, both branches above | `#4C000000` | 29.8% black, [values-night/colors.xml:590](evidence/launcher.md#source-005) |
| Taskbar-supporting large-screen branch, dark bright wallpaper | `#66404040` | Must not be applied to ordinary phones, [values-night/colors.xml:499](evidence/launcher.md#source-005) |
| Taskbar-supporting large-screen branch, dark dark wallpaper | `#66999999` | Same, [values-night/colors.xml:500](evidence/launcher.md#source-005) |

The base-color selection call chain is in [BigFolderUtil.java:36](evidence/launcher.md#source-016), where the phone bright-wallpaper branch also requires the default theme resource. The ordinary [folder_icon_bg.xml:3](evidence/launcher.md#source-001) is solid + corners + smooth-weight, with no permanent highlight stroke.

## 3. The Native SDK Is Indeed Service Blur Image + Local Shader; Do Not Stack Colors Twice

This round's added tracking completed the earlier gap of looking only at shader fragments:

1. `BlurDrawable` extends `ContinuousBlurDrawable`; the current constructor actually calls `super(surfaceControl, context, true)`; the default parameter bridge also enables the shader by default. [BlurDrawable.java:68](evidence/launcher.md#source-034)
2. `ContinuousBlurDrawable.setBlurParamsInternal`, when the shader is enabled, passes the blending parameters to `setBgAndFgBlendParams`, and only requires the service to recompute when blur parameters change. [ContinuousBlurDrawable.java:83](evidence/launcher.md#source-036)
3. `BlurParam.toFloatArray` in the usual shader-enabled branch sets the blending mode and A/B colors sent to the service to 0, retaining blur radius and other parameters. Existing evidence therefore does not support "the service blends once, then locally stacks gray again." A debug blendType can change the division of labor; runtime state was not observed. [BlurParam.java:346](evidence/launcher.md#source-035)
4. After receiving a BlurImage, the local shader is drawn first; only without an image is a placeholder drawn; when the shader is unavailable, direct image drawing may be used. [ContinuousBlurDrawable.java:164](evidence/launcher.md#source-036)
5. `LayerBlurDrawable` takes blurAlpha=1 in the normal desktop state; `setBlurAlpha` sets defaultAlpha to `1-alpha`. The default base image and blurred image are mainly switch/transition relationships; the ordinary night `#4C000000` must not be unconditionally stacked behind complete MIX/OVERLAY. [State:116](evidence/launcher.md#source-033), [Alpha:427](evidence/launcher.md#source-033)

Therefore, the local AGSL is not a backup implementation guessed from its name; it is an explicitly enabled path in this build. That still does not mean a specific phone's every frame runtime state was observed.

## 4. Alpha, Color Space, and "Why It Is Darker"

`BlurDrawableShaderBaseStringKt`'s main takes `uBitmap.eval(mapCoords).rgb`, then directly constructs a color with alpha=1. Ordinary folder MIX/OVERLAY updates only RGB; this round found no evidence this shader additionally performs gamma, toLinearSrgb, global brightness multiplication, or a final black overlay. [Main:14](evidence/launcher.md#source-043), [Blending:68](evidence/launcher.md#source-042), [doBlend:69](evidence/launcher.md#source-044)

Blending constants are passed to `setFloatUniform` as normalized float arrays, not as `layout(color)`-typed A/B uniforms; only the separate stroke color declares `layout(color)`. Android's color-management support alone must not be used to assert a definite missing gamma correction here. [BlurDrawableShader.java:218](evidence/launcher.md#source-042)

The SDK supports brightnessScope, but the default is `[0,1]`; the folder initialization traced did not set it to a darker range. [BlurParam.java:436](evidence/launcher.md#source-035)

Assuming opaque sRGB numeric input, no wallpaper pre-mask, and no other runtime transforms, the current ordinary dark formula yields: black `#000000 → #1D1D1D`, mid-gray `#808080 → #7D7D7D`, white `#FFFFFF → #E9E9E9`, and the user's proposed blue `#096692 → #23698D`. This is a formula numerical illustration, not a real-device screenshot measurement. The formula raises the darkest tones, so these parameters alone cannot prove "the entire background should be darker."

Currently supportable explanations have explicit scope: ordinary icons do have a very black independent base image; no-blur phone folders do have about 30% black ordinary background. Which branch the user's device uses, the wallpaper brightness actually sampled by the service, the BlurService kernel/sampling color, system compositing color gamut, and display management have no runtime evidence. **These unverified differences must not be directly rewritten as an arbitrary 20% or 25% black coefficient.**

## 5. Folder Highlights and Edges

Complete blurred material has an optional texture stroke: `refreshBlurDrawableParam` sets parameters only when the system texture-stroke switch is on and the current object allows it; otherwise it explicitly clears them. [LayerBlurDrawable.java:380](evidence/launcher.md#source-033)

The switch state initially is -1, and `isTextureStrokeOpen` requires exactly 1. [TextureStrokeController.java:38](evidence/launcher.md#source-031). The stroke defaults to white, with near/far alpha inputs of 0.35/0.20 respectively, plus size/corner and outward/inward decay; it cannot be directly equated with a CSS 35% white border. [AGSLGradientStrokeParam.java:583](evidence/launcher.md#source-030)

There is also a path adding an independent glassFrame only when `isRLMDevice`; it must not be treated as a layer necessarily present on this firmware. [LayerBlurDrawable.java:624](evidence/launcher.md#source-033)

This round found no evidence that ordinary folder MIX/OVERLAY base fill includes a fixed "white above, black below" vertical gradient. The dark gradient for ordinary app icons belongs to another path and must not be transferred as a folder light/dark rule.

## 6. Opened Folder Content Is Not the Desktop Folder Icon

`OplusFolder.onFinishInflate` separately takes `folder_animator_background` and `folder_content_background`; the animation background uses the folder's ordinary drawable; the content background initially has alpha=0 and is managed by an independent animation. [OplusFolder.java:1550](evidence/launcher.md#source-037), [OplusFolderAnimationManager.java:677](evidence/launcher.md#source-020)

The ordinary folder layout's content background references `launcher_folder_content_background`; that XML defines a 1dp stroke and independent content corner radius, with no solid background declared directly matching the icon. [Layout:63](evidence/launcher.md#source-004), [Drawable:3](evidence/launcher.md#source-003)

This sufficiently proves icon state, expanded content, and animation transitions should be analyzed separately; it does not suffice to derive the final darkness of the expanded full-screen wallpaper scrim. This round did not fully track OPlusFolderExtV2, LauncherState/DepthController expanded background compositing, leaving it unresolved; the darkening after opening a folder must not be incorrectly attributed to icon material.

## 7. The Dock Cannot Unconditionally Be Treated as Folder Material

`OplusHotseat.setDockerBackground` creates a complete blur drawable only when new blur is available and the device has large-screen capability; otherwise it uses `ExpandUtils.getHotseatNormalBgDrawable`. [OplusHotseat.java:1500](evidence/launcher.md#source-021)

| Ordinary phone Dock condition | Android ARGB | Meaning |
| --- | --- | --- |
| Light ordinary wallpaper | `#4CFFFFFF` | About 29.8% white base |
| Light bright wallpaper | `#1E000000` | About 11.8% black base |
| Dark, both wallpaper types | `#1E000000` | Night overrides the ordinary branch; the bright branch inherits the default black base |
| Ordinary Dock stroke | `#2EFFFFFF` | About 18% white; the drawable does indeed reference stroke resources |

Sources: [ExpandUtils.java:954](evidence/launcher.md#source-017), [values/colors.xml:1744](evidence/launcher.md#source-006), [values-night/colors.xml:522](evidence/launcher.md#source-005), [hotseat_bg.xml:4](evidence/launcher.md#source-002). Only the large-screen blur branch reuses the folder's blending parameters, [OplusHotseat.java:443](evidence/launcher.md#source-021).

DesktopGo unifying folders, Dock, and search boxes into soft mist is a design choice for this project; it must not be claimed to be ColorOS's original unified approach for all surfaces.

## Evidence Limitations and Completion Status

This round's new targeted decompilation is saved in DesktopGo's ignored `build-script/coloros-launcher-{backend,continuous,icons,dark-icons}-analysis-20261111`. It uses the existing FocusedJadx / JADX bridge, installs no tools, and does not modify global configuration. One request mistakenly filled in the nonexistent `com.android.launcher3.folder.FolderIconType`; the command exited after successfully outputting ContinuousBlurDrawable; the actual package `folder.icontype` was then used to complete it. The nonexistent class name was not used as behavior evidence.

The ordinary icon loader has one `loadUxIcon` overload with a type-inference error; the associated OplusFolder decompilation has DesktopRepository and other dependency errors and unknown Android class warnings. The cited short methods and constants have complete text; full coverage and dynamic call order are not guaranteed.

Answered: folder complete material day/night parameters and order, normal-state alpha relationship, service/local-shader division of labor, fallback base colors, conditional strokes, ordinary icon dark redraw, and Dock branch differences. Partly answered: the composition of the opened folder content layer. Unanswered: a specific phone's runtime switches, native blur kernel, actual color management, final expanded full-screen scrim compositing, and final on-screen visual consistency. Static formula agreement was not treated as real-device appearance agreement.
