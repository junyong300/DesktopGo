# ColorOS 16 Light/Dark Materials: Desktop, Folders, and System Cards

> In-project archive: 2026-11-11. Original report from `D:/Project/other/ColorOS16/analysis/material-light-dark-deep-findings-20261111.md`; the body preserves the investigation-time conclusions and limitations, and source links now point to in-project evidence excerpts with original line numbers. "This round" in the historical context refers to the analysis phase; this archive did not implement material changes. See [README](README.md) for the reading entry, and [Implementation Plan](implementation-plan.md) for the subsequent plan.

This round was a static investigation. It did not modify DesktopGo materials, components, styles, or the staging area, did not start APKs, DesktopGo, browsers, or emulators, and did not take screenshots. New files are only the analysis report and targeted decompilation output.

## Scope and Evidence Identity

It follows the OnePlus PKR110 firmware `PKR110_16.0.9.401(CN01)` analyzed in this directory, without generalizing to all ColorOS 16 devices.

- OplusLauncher 16.6.13, SHA-256 `3b023e0211f8660988ff1cf7bb4c37129e07d3ce506e8047f8542fbfa64ba3cf`.
- SystemUI 16.99.12; this round re-read the complete APK hash: `376e29fe98139720c8d696cfdc0f48d9c3494ed92cecbfcfb0323e33d6fb86e2`.
- Reused existing REA package identity and class inventory: `ev_59653a8ac8b7c6724d0787354dd2a4a0ce551f83d9bf212d71281f81e0ccac97`, `ev_c98b842b1586e63b200b9bd83e010e32c9c20afe1a9ec50121fec40ff1d9fda8`; desktop identity is `ev_09b4165d1f105e2a2dc1122818182d79dbcc6945d58d8fdf0cab03430f4876d1`.
- This round's REA MCP tools were not connected; already verified FocusedJadx and JADX 0.7.1 JAR were reused, without changing MCP or system configuration. New Java is ordinary JADX static output and is not falsely called new REA Evidence.
- All 8-bit colors below use Android **AARRGGBB**; percentages refer to that color parameter's alpha, not the surface's overall transparency and not final pixels.

Detailed investigations: [Desktop and icon detailed evidence](launcher.md), [QS and COUI detailed evidence](systemui.md).

## Core Conclusions

ColorOS has no "unified frosted glass" covering all objects. At minimum, ordinary app icons, desktop folders, ordinary phone Dock, system notification cards, QS cards, and COUI ordinary cards must be separated. Their sampling sources, blending rules, dark targets, stroke conditions, and fallback paths differ.

The user's statement "system cards are darker" has clear parameter evidence: the ordinary notification dark branch uses `LUMINOSITY(#CC262626)` and `OVERLAY(#66383838)`, combined with an independent panel recipe. The desktop folder's normal dark path is `MIX(#33999999) → OVERLAY(#A3737373)`, without the notification set of parameters that lowers brightness.

Therefore, the dark notification material can explain system cards' dark tendency, but it cannot directly prove folders should add the same black layer. The specific reason real-device folders are darker than DesktopGo still requires identifying which branch the device actually takes: blur, ordinary background, themed icons, or another capability branch.

| Object | Light/typical handling | Dark handling and differences |
| --- | --- | --- |
| Ordinary app icon | Each app/theme's own foreground and base image | Dark redraw for qualifying icons uses `#FF383838 → #FF151515`; the NightShadow theme uses `#FF0F0F0F`, not wallpaper blur |
| Desktop folder | MIX + DODGE_BG chosen by wallpaper brightness | MIX + OVERLAY, continuing to retain wallpaper brightness and color; about 30% black background separately when no blur |
| Ordinary phone Dock | About 30% white or about 12% black base color | About 12% black, with its own white stroke; large-screen complete blur takes another capability branch |
| Ordinary notification card | Panel + four-step card, card LUMINOSITY target `#CCCCCC` | Card LUMINOSITY target `#262626`, combined with dark-gray OVERLAY; brightness is more controlled |
| QS inactive tile | Local LUMINOSITY `#4D8C8C8C` + OVERLAY `#80B2B2B2` | Local LUMINOSITY `#66262626` + OVERLAY `#66383838`, plus the panel recipe |
| COUI ordinary card | White card with `#F0F1F2` page | About 10.2% white card on a black page, compositing to about `#1A1A1A`; ordinary raised surface `#1E1E1E` |

Ordinary app icon dark redraw also requires specific icon style, the icon dark switch, and system dark to all be satisfied; NightShadow is another icon theme and must not be used as a generic name for system night mode. Some QS FluidGlass branches directly bind WebP backgrounds with highlights, and should also be separated from the platform-blur shader branch. Conditions, resources, and source line numbers are in the two detailed reports.

## 1. Desktop Folder Normal Blur and Ordinary Background

`BlurMaterialColor` and the folder construction chain confirm the following parameters. The blur parameter is the vendor API's `800`; its unit is unproven and must not be directly written as 800 CSS px.

| Folder state | First step | Second step |
| --- | --- | --- |
| Light, ordinary wallpaper | MIX: `#3D2E3033`, about 23.9% | DODGE_BG: `#FF37393E`, 100% |
| Light, bright wallpaper | MIX: `#1A000000`, about 10.2% | Second-layer alpha 0, does not change color |
| Dark, both wallpaper types same | MIX: `#33999999`, 20% | OVERLAY: `#A3737373`, about 63.9% |

Ordinary/fallback background also has light `#66A6A6A6`, `#66E0E0E0`, and night `#4C000000`. **These are not extra base colors that must be stacked on top of the complete material above.** In the normal material state, `LayerBlurDrawable` uses blur alpha 1 and default alpha 0.

Launcher's visible Java/AGSL chain is: the service returns a blurred image, and the local shader blends colors; when the local shader is enabled, the blending parameters sent to the service are zeroed to avoid double blending. The normal path calls the shader and must not be described as using this code only for fallback.

This folder dark formula raises very dark channels rather than unconditionally blackening. Assuming no mask, uniform input, and calculation of only the extracted color formulas: black input outputs about `#1D1D1D`, `#808080` outputs about `#7D7D7D`, and `#096692` outputs about `#23698D`. These are mathematical examples, not phone measurements.

As a comparison of a different branch, compositing the ordinary background `#4C000000` alone onto `#096692` gives about `#064866`; this is indeed darker, but that does not establish that the user's device is taking that branch.

Edge highlights belong to a conditional branch. No evidence supports adding a fixed full-surface "white above, black below" gradient or a permanent prominent border to every folder. See the desktop detailed report for the complete path and ordinary icon night redraw.

## 2. Ordinary Notification Card: Four-Step Shader Parameter Chain

The new investigation went beyond the old `systemui-findings.md` summary listing only `notification_material_blur_bg`.

The entry point is `ViewBlurManager.getMixConfig`; ordinary notifications use `MixColorWithShader`, combined with the panel background via `panelElementPlatformMixWithShaderConfig`. `ShaderBlendParamHelper.updateMixMultiShaderParams` generates the list in this order:

1. Panel top parameter.
2. Panel bottom parameter.
3. Card top parameter.
4. Card bottom parameter.

Here, top/bottom are color-layer field names, **not the upper and lower halves of the control**. The parameters contain no vertical gradient coordinates.

| Order | Light mode | Dark mode |
| --- | --- | --- |
| Panel top | LUMINOSITY: `#99333333`, 60% | LUMINOSITY: `#A6404040`, about 65.1% |
| Panel bottom | OVERLAY: `#80999999`, about 50.2% | OVERLAY: `#80999999`, about 50.2% |
| Card top | LUMINOSITY: `#B3CCCCCC`, about 70.2% | LUMINOSITY: `#CC262626`, 80% |
| Card bottom | DODGE: `#73BFBFBF`, about 45.1% | OVERLAY: `#66383838`, 40% |

SystemUI's own `ShaderBlendParam.getModeString` confirms: 2=OVERLAY, 4=DODGE, 5=LUMINOSITY. Do not conflate these numbers with the old `MixColor` material mode numbers. LUMINOSITY adjusts brightness while trying to preserve the background color relationship; it is not equivalent to ordinary alpha coverage of the same gray.

This dark recipe has a clear dark-charcoal brightness target. It differs from the folder first mixing in 20% mid-gray and then OVERLAY, and must not be grouped as the same material merely because both are "blur + gray."

Further, from the **SystemUI APK itself**, `DrawableShader` and `BlurDrawableShaderBlendStringKt` were extracted, not borrowed from Launcher's formula. The latter's `appendBlendMainMethodString` iterates the parameter array in order; LUMINOSITY uses `(0.3, 0.59, 0.11)` luminance weights and out-of-range compression, and OVERLAY then computes per channel. Below, only the selected four-step recipe is calculated: input is assumed already blurred and about to enter the shader as uniform opaque RGB, `blurAmount=1`; it excludes other blending parameters, optional strokes, subsequent compositing, or display color management:

| Input | Launcher dark folder two-step formula | SystemUI dark ordinary notification four-step formula |
| --- | --- | --- |
| `#000000` | `#1D1D1D` | About `#1F1F1F` |
| `#808080` | `#7D7D7D` | About `#262626` |
| `#FFFFFF` | `#E9E9E9` | About `#2E2E2E` |
| `#096692` | `#23698D` | About `#012F44` |

This is a formula explanation, not pixel regression or real-device measurement. It reveals an important difference: the notification recipe converges a wide brightness range of neutral backgrounds to dark charcoal, while preserving dark color tints on colored backgrounds; the folder formula retains much larger background brightness variation. A fixed `background-color` or simply increasing the blur radius cannot substitute for this difference.

The two panel alphas change with `blurAmount`, while the two card items retain their own parameters; blur strength also multiplies `blurAmount`. The maximum configuration reads `blur_radius_platform_config=450`. These indicate expansion/collapse processes also change the material, so transition frames should not be treated as the fixed final state.

`PlatformBlurDrawable.applyBlurConfig` first clears the ordinary mask, then explicitly enables the shader and passes the list. Therefore, in this complete shader path, `#CC333333` must not be additionally stacked.

Evidence:

- [ViewBlurManager: ordinary notification recipe](evidence/systemui.md#source-023), construction and initialization at lines 576, 1267.
- [Panel recipe and combination](evidence/systemui.md#source-026), combination at line 78.
- [Notification light resources](evidence/systemui.md#source-014), [dark resources](evidence/systemui.md#source-013).
- [Shader parameter order](evidence/systemui.md#source-059).
- [SystemUI mode numbers](evidence/systemui.md#source-045).
- [SystemUI's own formula and order iteration](evidence/systemui.md#source-056), loop at line 50.
- [Apply parameters and clear mask](evidence/systemui.md#source-028).

## 3. Other Notification States Are Not the Same Layer Transparency

### Lock-Screen Stacking

`KeyguardStackingBlurConfig` separately configures two stacked-card layers. Light stacking background parameters are empty, while dark stacking retains the panel recipe; it does not simply reduce the transparency of the same background as a whole.

| Card layer | Light top / bottom | Dark top / bottom |
| --- | --- | --- |
| Normal card | `#B3CCCCCC` / `#73BFBFBF` | `#CC262626` / `#66383838` |
| First stacking layer | `#99999999` / `#73BFBFBF` | `#99262626` / `#66383838` |
| Second stacking layer | `#5E737373` / `#73BFBFBF` | `#66404040` / `#66383838` |

Source: [KeyguardStackingBlurConfig](evidence/systemui.md#source-025); colors come from the above values/values-night resources.

### Floating Notifications, Low Gaussian, and Fallbacks

Floating notifications separately use motion blur: light top `#B2A8A8A8`, bottom `#FF333333`; dark top `#B3262626`, bottom `#FF808080`. These enter the legacy `MixColor` and framework `BackgroundBlurDrawable`/`OplusBlurParam` paths; legacy modes 4/5 must not be read as shader modes 4/5.

The low-Gaussian branch also has independent parameters; some paths add Material3 colors computed from the wallpaper's dominant color. `ViewBlurManager.access$updateColorValues` tone parameters for card requests are daytime 95, nighttime 30, and for button requests daytime 70, nighttime 40; these are color inputs and must not be interpreted as percentage gray.

`notification_material_blur_bg` light `#CCFFFFFF` and dark `#CC333333` do exist: the static blur path uses it as a mask; the motion path uses it when there is no dedicated blending configuration; the complete platform shader path need not stack that color again. The old report's numbers are not wrong, but they are insufficient to describe the entire actual drawing chain for ordinary notifications.

Device animation tier, third-party themes, super power saving, and whether the system disables Gaussian blur all affect the branch. `decideBlurType` explicitly may choose an ordinary drawable, wallpaper mixing, or platform blur; floating notifications are also subject to high/medium Gaussian capability conditions.

Evidence:

- [Motion / static parameter consumption](evidence/systemui.md#source-029), static mask near line 382.
- [Floating notification modes](evidence/systemui.md#source-023).
- [Dynamic coloring](evidence/systemui.md#source-023), [capability branches](evidence/systemui.md#source-023).

### Edge Highlights

Notifications have an independent `BlurStroke`, constructing near/far line parameter pairs, with alpha caps of about 0.4/0.2 and adjusted by binding state. `NotificationEffectRepository` reads `system_material_stroke_enable`, defaulting to 0 when unset; the ordinary drawable branch also prohibits corresponding capabilities. Therefore only "conditional edge highlights are supported" can be said, not that every notification has a permanently clear white edge.

Sources: [BlurStroke](evidence/systemui.md#source-024), [Settings and conditions](evidence/systemui.md#source-027).

## 4. Correspondence with Current DesktopGo Soft Mist

This round only read the current state, without modification:

- `folderMaterialColor.ts` uses Launcher folder's MIX → DODGE_BG/OVERLAY formula; it is not the notification four-step LUMINOSITY chain.
- Current dark `applyFolderMaterialVeil` directly returns, with no extra gray layer; CSS dark `--folder-material-shading: none`, and no fixed vertical light/dark layer. Still feeling not dark enough cannot be attributed to the gray layer or gradient already removed.
- Current light still has DesktopGo's own added RGB224, 18% neutral layer, and a gradient of top white 7% and bottom black 5.5%. These are not confirmed to belong to Launcher's native folder parameters.
- It uses a shared Canvas wallpaper texture with longest side 1024 and 32 CSS px blur; these are adaptation values and cannot be equated with Android BlurService input, kernel, sampling region, and device display results.
- Folders, Dock, and search sharing material is DesktopGo's product choice; the native ordinary phone Dock, browser-provided search widget, and folders do not automatically use the same native material.

Corresponding locations: [Color conversion](evidence/desktopgo.md#source-060), [Light additional layers](evidence/desktopgo.md#source-060), [Texture generation](evidence/desktopgo.md#source-061), [CSS light/dark layers](evidence/desktopgo.md#source-062).

If implementation continues later, first clarify whether the target is the "Launcher folder normal blur branch" or the "notification-style dark card appearance," then determine the recipe. Continuing to add black transparent layers would constitute a new DesktopGo adjustment and must not be labeled as a ColorOS folder native rule extracted in this round.

## 5. Coverage and Unproven Parts

Answered: desktop folder day/night parameters, ordinary background versus blur state differences; ordinary icon versus folder category differences; ordinary/stacked/floating/low-Gaussian notification parameters and selection conditions; QS/COUI material differences; conditional strokes; which recipe DesktopGo currently uses and which layers are self-added.

Partly answered: SystemUI shader parameters were traced to its own `DrawableShader`, parameter order, and AGSL blending formula; the vendor blur service's actual sampling, native implementation, and device runtime state were not observed. The locally read shader does not mean all low-capability, motion, and theme branches use the same backend.

Unproven: the user's phone's current active theme/icon pack, animation capability tier, stroke switch, blur backend actual state, wallpaper service input, all runtime overlay merge results, and screen color management. Therefore this round cannot declare real-device visuals consistent with DesktopGo, nor uniquely attribute "darker" to gamma, a missing mask, or a particular fallback.

New `focused/notification-material-20261111` decompilation reported 11 warnings and `focused/notification-pipeline-20261111` reported 7 warnings, involving unknown Android types, duplicate code, etc.; `NotificationBackgroundViewExtImp.draw` has a suspicious null condition and uninitialized local variables, and is not used as a reliable reconstruction basis for a complete runtime branch. The main evidence for the ordinary notification recipe in this document comes from the structurally complete `getMixConfig`, parameter helper, resources, and `PlatformBlurDrawable.applyBlurConfig`. New output did not execute the APK.

All analysis commands completed and exited; no service was started or port listened on. Product code was not modified, so product tests were not run; static investigation results are not proof that visual tests passed.
