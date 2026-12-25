# Soft Mist Launchpad Material

> On 2026-11-11, the deep analysis was archived into the [ColorOS materials research entry](research/coloros16-materials/README.md). Both themes now use blurred wallpaper blended with a semi-transparent neutral color: light gray over light themes, near-black over dark themes, preserving the background's brightness and color. Dark mode dropped brightness compression and extra desaturation after feedback that different backgrounds all looked like the same gray. The original day/night formula is kept separately as a reference; the current adaptation parameters do not claim to be the phone's native recipe.

Settings entry: Settings → Language and appearance → Launchpad material → Soft Mist. Legacy settings keep using the default glass. Folder icons, the Dock bar, and the top search box share the same material setting and texture. Existing corner radii, continuous curvature, sizes, inner icons, and padding are preserved. Persistence keys and values are unchanged, so users who already chose Soft Mist do not need to choose again.

## Verified native drawing path

The target was `D:/Project/other/ColorOS16/analysis/extracted/system_ext/priv-app/OplusLauncher/OplusLauncher.apk`, version 16.6.13, SHA-256 `3b023e0211f8660988ff1cf7bb4c37129e07d3ce506e8047f8542fbfa64ba3cf`. It reused `analysis/launcher-findings.md`, `analysis/focused/launcher`, and `analysis/focused/launcher-material`, and appended checks of the following classes with the existing FocusedJadx tool:

- `OplusPreviewBackground.initBlurDrawable`: folders create a `LayerBlurDrawable`, read `getBlurColorParams`, and call `setBlurParams(800, blendMode, blendColor, mixColor)`.
- `OplusBlurProperties.prepareBlur/setBlurParams`: ordinary folder gray values go into `setPlaceHolderColor`, while material parameters are passed separately into `BlurParam.setMaterialParams`. Ordinary background XML therefore cannot be treated as the complete material.
- `OplusBlurProperties.toUXMode`: mode 3 is DODGE and mode 4 is OVERLAYER. In `BlurMaterialColor`, day bright wallpapers use mix `#00000000` and blend `#1A000000`; day ordinary wallpapers use mix `#FF37393E` and blend `#3D2E3033`; night uses mix `#A3737373` and blend `#33999999`, all in Android ARGB.
- `BlurParam.setMaterialParams(mode, blendColor, mixColor)` stores blend in A and mix in B; `BlurDrawableShader.mappingBgBlendParams` runs `MIX(A) → DODGE_BG(B)` for mode 3 and `MIX(A) → OVERLAY(B)` for mode 4. This corrects the earlier reversed order of doing dodge/overlay first and then a plain overlay.
- `BlurDrawableShaderBlendStringKt`'s DODGE_BG is `d / (1 - s + 1e-8)`, first interpolated by source alpha and then clipped by output channels; Canvas color-dodge clips early and cannot be used as a fully identical implementation. Ordinary folders in modes 3/4 do not use LUMINOSITY from the `setBlurProgress` animation path.
- `WallpaperResolver.resolveWorkspaceEditModeForStatic` selects the bright-wallpaper branch when overall image brightness is `>= 196`. `WallpaperUtil.calculateWallpaperColor` delegates to `ImageProcess.getBitmapBrightnessValue`; the latter is a JNI method whose native brightness formula is not yet resolved.
- `LayerBlurDrawable.refreshBlurDrawableParam`: only when the system texture-stroke switch is on and the current object may draw does it call `setGradientStrokeLineParams`; otherwise it explicitly clears the stroke parameters. `mTempShowTextureStroke` starts as true, but that alone does not establish that a particular device normally shows a visible border.
- `AGSLGradientStrokeParam`: default white stroke, nearLineAlpha=0.35 and farLineAlpha=0.20, decaying along the edge and inward; the exact spatial parameters depend on size, radius, and the native shader.
- Ordinary XML has light colors `#66A6A6A6` and `#66E0E0E0` and night `#4C000000`. These are evidence for native ordinary/fallback backgrounds, not a basis for requiring the complete material to layer one more on top; DesktopGo's fallbacks for both themes have been adapted separately.

The first round of targeted decompilation files is saved in the Git-ignored `build-script/coloros-folder-material-reference-20261111` and `build-script/coloros-folder-material-detail-20261111`. These are plain JADX static outputs, not REA Evidence and not device runtime observations; the tool reported unknown Android types and other associated-method structure warnings.

Later color checks reused the same APK (SHA-256 re-verified) and appended output to the following ignored directories:

- `build-script/coloros-material-shader-20261111`: `BlurParam`, `ShaderBlendParam`, `BlurDrawableShader`, and shader strings.
- `build-script/coloros-material-path-20261111`: `BaseDrawable` and `WallpaperResolver`.
- `build-script/coloros-material-brightness-20261111` and `build-script/coloros-material-metric-20261111`: `WallpaperUtil` and `ImageProcess`.

The REA doctor reported that no tools are registered for the current Codex, but the existing JADX was available, so existing FocusedJadx was used for plain static analysis without modifying global configuration. Associated-class analysis reported a `LauncherBitmapManager.makeLauncherRootView` structure error and other type/structure warnings; the parameter mappings, shader strings, and threshold methods cited here all have complete output, but static results do not represent every branch actually enabled on a device.

## DesktopGo implementation

1. `folderMaterialTexture.ts` generates a shared wallpaper texture with Canvas: the same centered cover framing as the desktop, the user's background mask, edge extension, and blur, then passes it to `folderMaterialColor.ts` for the corresponding theme's blending. Successful output is a composited texture that already includes the wallpaper, with no further overlay. The texture's longest edge is capped at 1024 so every folder does not decode or blur separately.
2. `folderMaterialSurfaceSync.ts` aligns the background to the actual rectangles of the desktop wallpaper layer and folders, compensating for local scale during drag/resize. It supports folders of every grid size, the Dock bar, the top search box, creation preview, drag portals, and the foreground of right-click menu copies; it handles `important` values in copied styles so overlays do not freeze a stale background. Scroll/resize/theme changes trigger updates, updates continue during CSS animations, and there is no persistent refresh loop when idle. Changing the wallpaper or material clears observers, events, and textures.
3. `folder-material.css` draws no persistent highlight ring, inner stroke, or outer shadow, and adds no extra white border when the Dock opens or a creation preview appears. It keeps transparent border placeholders and changes no corner radii or geometry. Independent interaction hints for drag-receive, resizing, and keyboard focus keep their existing implementations; forced-colors mode still keeps system color boundaries for identification.
4. The global WebView2 `backdrop-filter: none !important` anti-tearing rule is preserved. The actual Soft Mist effect comes from the already-blurred plain background image, so it still works when backdrop filtering is disabled.
5. The Dock bar and top search box are explicitly added to the shared surface via `launchpad-material-surface`, while folders continue to use `folder-icon-surface`. They reuse the same texture generation, coordinate alignment, and cleanup logic; search-result panels and dropdown menus are not included. The search box material is drawn by its outer container, and the input uses appearance-none with a transparent background. All three use the same Soft Mist texture and fallback base color; the search box has no dedicated neutral fill, so different positions still vary with the wallpaper color beneath them. Switching back to the default glass clears texture overrides uniformly. Filter buttons keep their original glass background, border, and hover styles, clearing inherited wallpaper text shadows. The container keeps its input focus outline at offset 0, directly against the surface edge; filter buttons keep their keyboard focus hint. Under custom wallpapers, search text follows the icon-title color, with opacity and forced-colors mode restoring the appropriate foreground color.
6. `folderMaterialColor.ts` owns color transforms alone: `applyLauncherFolderMaterialColors` retains the native MIX → DODGE_BG/OVERLAY only as a native reference; the product entry point `applyFolderMaterialColors` shares the same blending formula, mixing light themes with 40% neutral light gray and dark themes with 50% near-black. Neither theme first overlays the native gray and then processes it, and there is no separate `applyFolderMaterialVeil`. One shared Canvas read/write pass serves scroll and drag without repeating processing, and CSS does not overlay a second time. On read failure, light falls back to translucent `#E0E0E066` and dark to `rgb(16 16 16 / 50%)`; fallback colors are not additionally layered over a successful texture.
7. `folderMaterialAppearance.ts` continues to own wallpaper decoding and brightness sampling; settings saving, main-window sync, and language switching reuse the existing appearance pipeline.
8. `folder-material.css` and the synchronizer are restored to a single wallpaper-texture layer, with neither theme adding a fixed vertical brightness gradient; background-image, size, and position have consistent layer counts. Right-click copies still clear stale local textures and brightness variables so old copied styles do not freeze the background. Reduce-transparency and forced-colors modes disable textures and use the corresponding system/solid surfaces. Corner-radius and border rules are unchanged.

## Platform adaptation boundaries

The native reference function's blending order, RGB/alpha parameters, and DODGE_BG/OVERLAY formulas are aligned with the shader inside the APK; the current product's two themes no longer use that reference output directly. The Android BlurService blur kernel and screen color management do not run in WebView. The 32 CSS px blur still belongs to DesktopGo adaptation parameters and does not claim pixel-identical output with the vendor GPU. The native highlight's 35%/20% values are shader inputs that still need spatial decay and compositing, so they cannot be mapped directly to a fixed-opacity CSS border; the current implementation does not simulate that optional branch.

### User-provided folder appearance reference

The user then provided a crop of a real ColorOS folder: the base is a thick, low-saturation dark warm gray, internal wallpaper brightness variation is very weak, and there is no clear white frame or fixed white-top/black-bottom. This image is only an appearance-direction reference; no screenshot color sampling, pixel comparison, or image regression was done, and a crop alone cannot determine which backend a device selected or recover the original wallpaper.

After the user supplied an explicit light-theme reference (`codex-clipboard-c7ac04da-a545-40d0-a89a-d85b3260678b.png`), direct observation showed: the left vertical folder leans gray at the top and warm at the bottom, and the top small folder and bottom-right folder have different background tones; wallpaper detail is blurred, but large-scale brightness and color still clearly participate in the surface. There is no obvious white frame. This image was used only for appearance judgment, with no color sampling, pixel comparison, or image tests, and it did not determine which shader branch a device actually enables.

The previous light theme compressed neutral black-to-white into `#ACACAC..#D7D7D7`, keeping only 20% of the color difference, which made visible background variation too weak and, per user feedback, looked like an opaque base. This pass removed the light exponential curve and instead blends the blurred wallpaper directly with a semi-transparent neutral light gray; fixed-direction gradients still do not participate in drawing.

Light adaptation:

```text
Input: blurred RGB, values in range 0..255
Output channel = input channel × 0.60 + 224 × 0.40
```

60% of the blurred wallpaper participates in the output, restoring background brightness and color difference; 40% of `#E0E0E0` provides the light mist. This color and opacity also exist in the extracted ordinary light fallback resources, but applying it over a blurred wallpaper is an adaptation this project made from the reference image, not proof that the phone's complete material uses that fallback recipe.

The user then pointed out that dark mode still looked like the same color over different backgrounds. The previous dark curve compressed neutral black-to-white into `24..108` and kept only 24% of the color difference; brightness differences between bright backgrounds were further converged by the exponential curve. The current dark mode removes both compressions, reusing the light theme's transparent-overlay blending logic but with near-black and an independent opacity:

```text
Input: blurred RGB, values in range 0..255
Output channel = input channel × 0.50 + 16 × 0.50
```

| Theme | Output for neutral black / mid-gray / white input |
| ---- | --------------------------------- |
| Light | `#5A5A5A` / `#A6A6A6` / `#F3F3F3` |
| Dark | `#080808` / `#484848` / `#888888` |

The light neutral output range widened from 43 levels to 153, and color-difference retention rose from 20% to 60%; dark color-difference retention rose from 24% to 50%, the neutral output range widened to 128 levels, and brightness variation no longer decays gradually with input brightness. The near-black overlay still darkens common wallpapers. No skin tone or warm-brown base color is hardcoded; warm/cool variation comes from the blurred wallpaper at the corresponding position. The 50% near-black is an adaptation value this project chose to balance translucency and dark appearance, not screenshot color sampling or a native APK recipe.

For the synthetic warm color `[170,140,110]`, light outputs `[192,174,156]` and dark outputs `[93,78,63]`. These are only algorithm examples, not screenshot pixels or visual-acceptance results.

**A pre-composited texture with alpha=1 does not mean the material lacks translucency.** The background already participates as input in the blend, so there is no need to lower the whole surface's or texture's opacity; lowering it again would let unblurred wallpaper detail bleed through, and lowering container opacity would also affect app icons and text. When textures are unavailable, both themes use their own semi-transparent overlay as a fallback, where there is translucency but no blur; reduce-transparency and forced-colors modes still explicitly use solid surfaces.

The previously added 18% light mist and whole-surface brightness gradient after native blending have been removed at the Launcher baseline stage; the current approach mixes light gray with the blurred wallpaper directly, no longer layering the native recipe. Gaussian blur preserves uniform colors, so increasing the blur radius cannot make textureless areas produce mist on their own. For a maskless, uniformly surrounding `#096692`, the pure numerical results are as follows; these are not screenshot measurements or real-device color promises:

| Theme and whole-image branch | Native formula output | Current shared texture value |
| ------------------ | ------------ | -------------- |
| Light theme, ordinary wallpaper | `#1773A3`    | `#5F97B1`      |
| Light theme, bright wallpaper   | `#085C83`    | `#5F97B1`      |
| Dark theme           | `#23698D`    | `#0C3B51`      |

Both current themes preserve the blurred wallpaper's translucency, and dark mode controls brightness with a near-black overlay; these are DesktopGo adaptations, not the phone's four-step LUMINOSITY pipeline, and they do not claim to restore that phone's full runtime state.

The existing decoding flow still keeps 32×32 sampling, alpha-weighted brightness, and the 196/255 brightness labels, and the native reference function keeps the corresponding branches. The current product color entry no longer receives that label; both themes process local blurred RGB continuously, and fallback base colors do not switch with the wallpaper brightness label. `ImageProcess`'s native computation is unresolved, so no claim is made that the labels match device classification exactly. Framing and the user mask still affect input colors; without a wallpaper or when Canvas is unavailable, each theme uses its fallback base color.

Opened folder content panels, search-result panels, and filter menus keep their existing panel materials.

## Verification

2026-11-11 dark translucency fix: 28 related tests, the full `pnpm.cmd test` suite of 660 tests, `pnpm.cmd build` (including TypeScript), strict lint on the related TypeScript files, Prettier, file-size and diff checks all passed. New/updated assertions cover visibly different color differences over different background hues, continuous dark brightness variation, the dark semi-transparent fallback, all three surfaces sharing the new texture on theme switch, and preservation of the light numeric regression. Full-project lint was not re-run this round; the previously recorded 16 errors and 3 warnings remain known stock. The build still shows Browserslist, layoutStore mixed-import, and large-chunk notices. The app was not launched; verification used synthetic values and DOM/CSS/drawing-command assertions, with no screenshots or pixel comparisons, and does not claim real-device appearance matches.

Historical record — 2026-11-11 light translucency fix: 27 related tests, the full `pnpm.cmd test` suite of 659 tests, `pnpm.cmd build` (including TypeScript), strict lint on the related TypeScript files, Prettier, file-size and diff checks all passed. Updated assertions cover light background brightness and color-difference retention, the semi-transparent fallback, the material not lowering icon/text opacity, light→dark→light shared textures, with dark values unchanged at the time. `pnpm.cmd lint` was re-run that round and still showed 16 errors and 3 warnings in unmodified files, covering drag lifecycle, Dock memoization, right-click menus, and menu exports. The build still shows Browserslist, layoutStore mixed-import, and large-chunk notices. The reference image was for appearance judgment only; verification used synthetic values, drawing commands, and DOM/CSS state, with no screenshots or pixel comparisons, the app was not launched, and no claim is made that real-device appearance already matches.

Historical record — 2026-11-11 light compression adaptation (superseded by the later translucency approach): 27 related tests, the full 659-test frontend suite, `pnpm.cmd build` (including TypeScript), strict lint on the changed TypeScript files, Prettier, file-size and diff checks all passed. At the time they covered the light gray base, bright-region limits, saturation convergence of saturated wallpaper colors, grayscale continuity for both themes, alpha preservation, light→dark→light shared textures for the three surfaces, and the opaque light fallback. Full-project lint was not re-run that round; the previously recorded 16 errors and 3 warnings remain known stock; the build still notes expired Browserslist data, layoutStore mixed imports, and large chunks. The app was not launched or screenshot-tested, and passing tests did not prove the phone's final light appearance matched.

Historical record — 2026-11-11 dark appearance adaptation: 26 related tests, the full 658-test frontend suite, production build (including TypeScript), strict lint on the changed TypeScript files, Prettier, file-size and diff checks all passed. At the time they covered preserving the light native recipe, dark brightness compression / color-difference convergence, grayscale continuity, alpha preservation, theme switching sharing the new output for the three surfaces, and the opaque base when no texture was available. Full-project lint was not re-run; the previous round's 16 errors and 3 warnings remain known stock; the build shows Browserslist, mixed-import, and large-chunk notices. The app was not launched, screenshot-tested, or claimed to finally match the reference.

Historical record — 2026-11-11 Launcher baseline implementation: 23 related tests and the full 655-test frontend suite passed, along with the production build (including TypeScript), strict lint on the changed TypeScript files, Prettier, file-size and diff checks. Full-project `pnpm.cmd lint` still showed 16 errors and 3 warnings in unmodified files, covering drag lifecycle, Dock memoization, right-click menu refs/effect, and menu component exports. The build retains expired Browserslist data, layoutStore mixed-import, and large-chunk notices. Rust/IPC was not changed and no Rust checks were run; the app was not launched or compared against the phone's visuals.

The related test commands for this round include search-box interaction verification:

```powershell
node --experimental-strip-types --import ./scripts/register-ts-test-loader.mjs --test src/lib/folderMaterialColor.test.js src/lib/folderMaterialRendering.test.js src/lib/folderMaterial.test.js src/lib/settingsStore.folderMaterial.test.js src/components/launchpad/LaunchpadSearchBar.test.js
pnpm.cmd exec eslint src/lib/folderMaterialColor.ts src/lib/folderMaterialTexture.ts src/lib/folderMaterialSurfaceSync.ts --max-warnings 0
```

Launcher baseline dedicated tests cover neither theme overlaying extra gray, no fixed vertical gradient being drawn, day/night branches, the `#096692` numeric regression, grayscale and color numeric vectors, continuous grayscale gradients, the 195/196 brightness boundary, post-blur blending, single-layer texture coordinates, shared textures, failure fallback and recovery. Tests use pure numeric formulas, drawing commands, and DOM state assertions, with no screenshots or image regression. The following commands are for related implementation checks:

Historical record (before this Launcher baseline implementation): after dark mode removed the extra gray and vertical gradient, 22 dedicated tests, the full 656-test frontend suite, the production build including TypeScript, strict lint on changed files, Prettier, file-size and diff checks passed. Full-project lint previously had 16 errors and 3 warnings in unmodified files; the build had expired Browserslist data, layoutStore mixed imports, and large chunks. Historical results are not results for this run. Switching back to default glass and then to Soft Mist clears and rebuilds the shared texture, but that was not taken as evidence of a current-user-window cache fault.

```powershell
node --experimental-strip-types --import ./scripts/register-ts-test-loader.mjs --test src/lib/folderMaterialColor.test.js src/lib/folderMaterialRendering.test.js src/lib/folderMaterial.test.js src/lib/settingsStore.folderMaterial.test.js
pnpm.cmd test
pnpm.cmd build
pnpm.cmd lint
pnpm.cmd exec eslint src/lib/folderMaterialColor.ts src/lib/folderMaterialPolicy.ts src/lib/folderMaterialTexture.ts src/lib/folderMaterialSurfaceSync.ts --max-warnings 0
pnpm.cmd exec prettier --check src/lib/folderMaterialColor.ts src/lib/folderMaterialColor.test.js src/lib/folderMaterialPolicy.ts src/lib/folderMaterialTexture.ts src/lib/folderMaterialSurfaceSync.ts src/styles/folder-material.css src/lib/folderMaterialRendering.test.js src/lib/folderMaterial.test.js docs/coloros-folder-material.md
node .codex/skills/maintain-modular-code/scripts/check-changed-files.mjs
git diff --check
```

The following are verification records from earlier stages.

Using state and drawing-command assertions, verify blending branches, cover framing, edge extension, blur drawing order, coordinate alignment, scaling, scrolling, theme refresh, right-click foreground copies, cancellation and resource cleanup, and that CSS does not depend on backdrop or change corner radii.

```powershell
node --experimental-strip-types --import ./scripts/register-ts-test-loader.mjs --test src/lib/folderMaterial.test.js src/lib/folderMaterialRendering.test.js src/lib/settingsStore.folderMaterial.test.js src/lib/appearance.test.js src/components/icons/focusedItemForeground.test.js src/components/icon-grid/views/folderTilePreviewGeometry.test.js src/components/icon-grid/views/folderVisualPolicy.test.js
pnpm.cmd exec tsc --noEmit
pnpm.cmd build
pnpm.cmd lint
pnpm.cmd exec eslint src/lib/folderMaterialPolicy.ts src/lib/folderMaterialTexture.ts src/lib/folderMaterialSurfaceSync.ts src/lib/folderMaterialAppearance.ts src/lib/appearance.ts --max-warnings 0
node .codex/skills/maintain-modular-code/scripts/check-changed-files.mjs
git diff --check
```

DesktopGo, Vite, the browser, or Tauri were not launched, and no screenshots or pixel comparisons were used. Passing tests do not mean ColorOS real-device and DesktopGo final screen appearance have been verified as identical.

This round's results: 49 related tests passed; TypeScript, production build, strict lint on changed files, Prettier, and file-size checks passed. Full-project lint still reports 16 errors and 3 warnings in unmodified files (drag control, Dock memoization, right-click menu refs/effect, and menu component exports). Existing production-build warnings include expired Browserslist data, layoutStore mixed imports, and large chunks.

Dock / search-box integration verification: 15 material tests, production build (including TypeScript), and strict lint, format, and file-size checks on the following files all passed. Full-project lint still shows the previous 16 errors and 3 warnings; this round's DockBar change only added the shared-surface class, so the existing memoization-rule error remains.

```powershell
node --experimental-strip-types --import ./scripts/register-ts-test-loader.mjs --test src/lib/folderMaterial.test.js src/lib/folderMaterialRendering.test.js src/lib/settingsStore.folderMaterial.test.js
pnpm.cmd exec eslint src/components/launchpad/LaunchpadSearchBar.tsx src/lib/folderMaterialSurfaceSync.ts src/components/settings/AppearanceSettingsCards.tsx src/lib/i18n/appearanceMessages.ts --max-warnings 0
pnpm.cmd exec prettier --check src/components/launchpad/LaunchpadSearchBar.tsx src/lib/folderMaterialSurfaceSync.ts src/styles/folder-material.css src/components/settings/AppearanceSettingsCards.tsx src/lib/i18n/appearanceMessages.ts src/lib/folderMaterialRendering.test.js docs/coloros-folder-material.md
```

Search-box whole-surface fix: 17 related tests passed, with new component-semantic tests covering a single material container for the three search sources plus input, focus, keyboard, and filter callbacks. `pnpm.cmd exec eslint src/components/launchpad/LaunchpadSearchBar.tsx --max-warnings 0`, changed-file Prettier, file-size checks, and the production build were run; the app was not launched for real-device verification.

Search-box material consistency and focus-ring fix: removed the search box's dedicated mist fill and restored single-layer background synchronization; the focus outline's `outline-offset` changed from 2px to 0. Regression checks cover all three surfaces sharing one texture and fallback color, forbidding a search-box-only material override, a focus ring with no outer offset, assistive-display modes, and filter-button glass styles not being overridden. The verification commands are below; tests check structure, drawing commands, and state and do not represent real-device appearance verification.

```powershell
node --experimental-strip-types --import ./scripts/register-ts-test-loader.mjs --test src/components/launchpad/LaunchpadSearchBar.test.js src/lib/folderMaterialRendering.test.js src/lib/folderMaterial.test.js src/lib/settingsStore.folderMaterial.test.js
pnpm.cmd exec eslint src/components/launchpad/LaunchpadSearchBar.tsx src/lib/folderMaterialSurfaceSync.ts --max-warnings 0
pnpm.cmd exec prettier --check src/styles/folder-material.css src/lib/folderMaterialSurfaceSync.ts src/lib/folderMaterialRendering.test.js src/components/launchpad/LaunchpadSearchBar.test.js docs/coloros-folder-material.md
pnpm.cmd build
node .codex/skills/maintain-modular-code/scripts/check-changed-files.mjs
git diff --check
```

All these checks passed. Full-project lint was not re-run; the previously recorded stock errors remain to be handled, and the production build still has the existing warnings above.

## Read-only check of a running instance on 2026-11-11 (before the blending-order fix)

With user authorization, a temporary hot-update diagnostic read DOM, computed styles, and Canvas drawing commands from the existing development instance and wrote to a local log; no screenshots, pixel comparisons, app launch, or restart were involved. The diagnostic module and temporary import were removed, and the DevTools opened during the check were closed.

- The computed background images of the search box, folders, and Dock all matched the root shared texture exactly; texture decode size was 1024×576, all three surfaces were opacity 1 with background-blend-mode normal and no extra filter.
- The wallpaper drawing region was 1280×720, with top-left at (16,16). The search box was at (344,40,624,44), with background position (-328,-24) and background size 1280×720, matching the wallpaper coordinates.
- The current theme was light with the ordinary wallpaper branch, with background mask and background blur settings both 0; all three fallback base colors were rgba(224,224,224,0.4). The search-box input element had a transparent background, with the outer container carrying the texture.
- When the texture was regenerated, the running Canvas accepted it and used blur(25.6px) at drawImage time, corresponding to 32 CSS px at the texture scale of 0.8; the regenerated PNG matched the current shared texture exactly.
- These results ruled out missing texture, decode failure, coordinate misalignment, and a search-box-only transparency override. Sampling different regions is a fact, but computed styles and drawing commands alone do not establish that this is the whole cause of the user-perceived difference; this check claimed neither that final screen appearance was fixed nor any further fill adjustment.
